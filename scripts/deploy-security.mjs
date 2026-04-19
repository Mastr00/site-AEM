/**
 * deploy-security.mjs
 * ------------------------------------------------------------------
 * One-shot deployer for the AEM Nice-PACA security lockdown :
 *   1. migration 006 (drop public INSERT + rate limiting + constraints)
 *   2. Edge Function `membership-submit`
 *   3. Edge Function `newsletter-subscribe`
 *   4. secret RATE_LIMIT_SALT (généré aléatoirement si absent)
 *
 * Usage : `npm run deploy:security`
 *
 * Prérequis (détectés automatiquement, instructions claires si manquants) :
 *   - Supabase CLI (via npx, déjà disponible)
 *   - `supabase login` effectué une fois (ouvre un browser)
 *   - Project ref `rgexrfokgfcvvdodjjdd` (lu depuis src/lib/supabase.js)
 *
 * Sortie (exit codes) :
 *   0 = tout OK
 *   1 = CLI absente
 *   2 = pas loggé
 *   3 = erreur de link / push / deploy
 * ------------------------------------------------------------------
 */

import { execSync, spawnSync } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// --- Styling helpers (aucune dépendance, couleurs ANSI) -----------

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = (...args) => console.log(...args);
const step = (msg) => log(`\n${c.bold}${c.blue}▶${c.reset} ${c.bold}${msg}${c.reset}`);
const ok = (msg) => log(`  ${c.green}✔${c.reset} ${msg}`);
const warn = (msg) => log(`  ${c.yellow}⚠${c.reset}  ${msg}`);
const err = (msg) => log(`  ${c.red}✖${c.reset} ${msg}`);
const info = (msg) => log(`  ${c.dim}${msg}${c.reset}`);

// --- Script --------------------------------------------------------

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    stdio: opts.capture ? ['inherit', 'pipe', 'pipe'] : 'inherit',
    cwd: ROOT,
    shell: process.platform === 'win32',
    ...opts,
  });
  return res;
}

function tryRun(cmd, args, opts = {}) {
  const res = run(cmd, args, { ...opts, capture: true });
  return {
    ok: res.status === 0,
    code: res.status,
    stdout: (res.stdout || '').toString(),
    stderr: (res.stderr || '').toString(),
  };
}

// --- 1. Check CLI --------------------------------------------------

step('Vérification de Supabase CLI');
const cliCheck = tryRun('npx', ['supabase', '--version']);
if (!cliCheck.ok) {
  err('Supabase CLI introuvable via npx.');
  info('Installe-la avec : npm install -g supabase');
  process.exit(1);
}
ok(`Supabase CLI v${cliCheck.stdout.trim()} disponible`);

// --- 2. Extract project ref from frontend --------------------------

step('Détection du projet Supabase de prod');
const supaClientPath = join(ROOT, 'src', 'lib', 'supabase.js');
const supaSource = readFileSync(supaClientPath, 'utf8');
const match = supaSource.match(/https:\/\/([a-z0-9]+)\.supabase\.co/);
if (!match) {
  err('Impossible de trouver l\'URL Supabase dans src/lib/supabase.js');
  process.exit(3);
}
const PROJECT_REF = match[1];
ok(`Projet cible : ${c.bold}${PROJECT_REF}${c.reset}`);

// --- 3. Check login ------------------------------------------------

step('Vérification du login Supabase CLI');
const whoami = tryRun('npx', ['supabase', 'projects', 'list']);
if (!whoami.ok) {
  warn('Tu n\'es pas loggé à Supabase CLI.');
  info('Exécute une fois, puis relance ce script :');
  info(`  ${c.cyan}npx supabase login${c.reset}`);
  process.exit(2);
}
ok('Login OK');

// --- 4. Link project -----------------------------------------------

step(`Liaison avec le projet ${PROJECT_REF}`);
const linkRes = tryRun('npx', ['supabase', 'link', '--project-ref', PROJECT_REF]);
if (!linkRes.ok) {
  // Peut-être déjà lié → on ignore cette erreur bénigne
  if (linkRes.stderr.includes('already linked') || linkRes.stdout.includes('already linked')) {
    ok('Déjà lié');
  } else {
    err('Échec du link — la sortie CLI :');
    log(linkRes.stderr || linkRes.stdout);
    info('Tu peux retenter avec : npx supabase link --project-ref ' + PROJECT_REF);
    process.exit(3);
  }
} else {
  ok('Projet lié');
}

// --- 5. Apply migration --------------------------------------------

step('Application de la migration 006 (lockdown + rate limiting)');
const pushRes = run('npx', ['supabase', 'db', 'push']);
if (pushRes.status !== 0) {
  err('Échec du `db push`. Regarde la sortie ci-dessus.');
  info('Tu peux retenter à la main : npx supabase db push');
  process.exit(3);
}
ok('Migrations appliquées');

// --- 6. Set RATE_LIMIT_SALT secret ---------------------------------

step('Génération / pose du secret RATE_LIMIT_SALT');
const saltFile = join(ROOT, '.supabase-salt.txt');
let salt;
if (existsSync(saltFile)) {
  salt = readFileSync(saltFile, 'utf8').trim();
  ok('Salt récupéré depuis .supabase-salt.txt (stocké localement, non committé)');
} else {
  salt = randomBytes(32).toString('hex');
  writeFileSync(saltFile, salt + '\n', 'utf8');
  ok(`Nouveau salt généré (${salt.slice(0, 8)}...) — sauvegardé dans .supabase-salt.txt`);
}

const secretRes = run('npx', ['supabase', 'secrets', 'set', `RATE_LIMIT_SALT=${salt}`]);
if (secretRes.status !== 0) {
  err('Échec du `secrets set`. Regarde la sortie ci-dessus.');
  process.exit(3);
}
ok('Secret RATE_LIMIT_SALT en place sur Supabase');

// --- 7. Deploy Edge Functions --------------------------------------

step('Déploiement des Edge Functions');

const functions = [
  'membership-submit',
  'newsletter-subscribe',
  // Redéploie aussi les existantes pour être sûr qu'elles tournent
  'newsletter-confirm-send',
  'newsletter-confirm',
];

// membership-submit et newsletter-subscribe sont des endpoints publics
// (pas de JWT valide depuis le front avec la publishable key) — leurs
// défenses sont dans le code. Les autres gardent verify_jwt=true.
const PUBLIC_FNS = new Set(['membership-submit', 'newsletter-subscribe']);

for (const fn of functions) {
  const fnPath = join(ROOT, 'supabase', 'functions', fn);
  if (!existsSync(fnPath)) {
    warn(`${fn} : dossier absent, skip`);
    continue;
  }
  info(`Deploying ${fn}…`);
  const args = ['supabase', 'functions', 'deploy', fn];
  if (PUBLIC_FNS.has(fn)) args.push('--no-verify-jwt');
  const depRes = run('npx', args);
  if (depRes.status !== 0) {
    err(`Échec du deploy de ${fn}`);
    process.exit(3);
  }
  ok(`${fn} déployée${PUBLIC_FNS.has(fn) ? ' (verify_jwt=false)' : ''}`);
}

// --- 8. Done -------------------------------------------------------

log(`\n${c.bold}${c.green}╔════════════════════════════════════════════════════════╗${c.reset}`);
log(`${c.bold}${c.green}║${c.reset}  ${c.bold}Déploiement sécurité terminé 🛡️${c.reset}                      ${c.bold}${c.green}║${c.reset}`);
log(`${c.bold}${c.green}╚════════════════════════════════════════════════════════╝${c.reset}\n`);

log(`${c.bold}État final :${c.reset}`);
log(`  • INSERT direct avec clé anon → ${c.red}refusé${c.reset} ❌`);
log(`  • Tous les formulaires passent par les Edge Functions`);
log(`  • Rate limit : 3/min, 20/h par IP (hashée, RGPD-OK)`);
log(`  • Kill-switch global : 30 adhésions/h, 100 newsletters/h`);
log(`  • Format strict (email, longueurs, locale) en contrainte DB`);
log(`  • Honeypot + timer 3s validés côté serveur`);

log(`\n${c.dim}Tu peux tester avec :${c.reset}`);
log(`  ${c.cyan}curl -X POST https://${PROJECT_REF}.supabase.co/rest/v1/newsletter_subscribers \\${c.reset}`);
log(`  ${c.cyan}  -H "apikey: <anon>" -H "Content-Type: application/json" \\${c.reset}`);
log(`  ${c.cyan}  -d '{"email":"test@test.com"}'${c.reset}`);
log(`  ${c.dim}→ doit renvoyer un 403 / permission denied${c.reset}\n`);

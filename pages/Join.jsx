import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  GraduationCap,
  Heart,
  Instagram,
  ShieldAlert,
  Skull,
  Wifi,
  Cpu,
} from 'lucide-react';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useScrollReveal } from '../src/hooks/useScrollReveal';
import { supabase } from '../src/lib/supabase';
import { haptic, celebrate } from '../src/lib/feedback';
import ZelligeDivider from '../components/ui/ZelligeDivider';

const STEP_COUNT = 3;

/* ------------------------------------------------------------------
   Ban "soft" via localStorage.
   Quand le leurre se déclenche, on marque le navigateur comme pincé.
   Toute visite de /join dans les 24h suivantes ré-affiche directement
   l'écran de vengeance — pas de 2e chance pour le bot naïf.
   Le bouton "Prouver que je suis humain" efface la marque.
------------------------------------------------------------------- */
const BAN_KEY = 'aem_trap_caught_at';
const BAN_DURATION_MS = 24 * 60 * 60 * 1000; // 24 h

const isBanned = () => {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(BAN_KEY);
    if (!raw) return false;
    const caughtAt = Number(raw);
    if (!caughtAt || Number.isNaN(caughtAt)) return false;
    return Date.now() - caughtAt < BAN_DURATION_MS;
  } catch {
    // localStorage peut lever (mode privé Safari ancien, quotas…) — fail-open
    return false;
  }
};

const markBanned = () => {
  try { window.localStorage.setItem(BAN_KEY, String(Date.now())); } catch {}
};

const clearBan = () => {
  try { window.localStorage.removeItem(BAN_KEY); } catch {}
};

/* ------------------------------------------------------------------
   Validation helpers — email + téléphone.
   --------------------------------------------------------------
   Note sur l'email : on ne peut pas *vraiment* vérifier qu'une adresse
   existe sans envoyer un message (et même les MX checks sont peu fiables
   côté client). On fait donc trois filtres qui attrapent ~95 % des fautes
   de frappe et des bots :
     1) Regex RFC-simplifiée mais stricte (TLD 2+ lettres, pas de .. ou de
        caractères interdits).
     2) Blocklist de domaines jetables (mailinator, yopmail, tempmail…) —
        ces adresses expirent en quelques heures, aucun intérêt pour nous.
     3) Détection des fautes de frappe sur les 10 domaines les plus
        courants (gmial.com → gmail.com, yaho.fr → yahoo.fr, etc.) avec
        suggestion visible pour l'utilisateur.
   --------------------------------------------------------------
   Téléphone : on accepte "+" puis 10 à 12 chiffres au total (indicatif
   1-3 chiffres + 9 chiffres pour le numéro local — format international
   standard E.164 légèrement restreint au cas d'usage FR/MA). Les espaces
   et séparateurs sont tolérés à la saisie puis strippés pour la validation.
-------------------------------------------------------------------- */
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'yopmail.com', 'yopmail.fr', 'tempmail.com', 'temp-mail.org',
  'guerrillamail.com', 'guerrillamail.net', 'trashmail.com', 'trashmail.net',
  '10minutemail.com', '10minutemail.net', 'throwawaymail.com', 'getnada.com',
  'fakeinbox.com', 'sharklasers.com', 'emailondeck.com', 'maildrop.cc',
  'dispostable.com', 'mailnesia.com', 'mytemp.email', 'tmpmail.org',
  'mohmal.com', 'spambox.us', 'inboxbear.com',
]);

const COMMON_DOMAINS = [
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.fr', 'hotmail.com',
  'hotmail.fr', 'outlook.com', 'outlook.fr', 'live.com', 'live.fr',
  'icloud.com', 'protonmail.com', 'proton.me', 'orange.fr', 'wanadoo.fr',
  'free.fr', 'laposte.net', 'sfr.fr', 'bbox.fr', 'neuf.fr',
  'univ-cotedazur.fr', 'etu.univ-cotedazur.fr', 'skema.edu', 'edhec.com',
];

// Distance de Levenshtein — version rapide pour strings courts (<30 chars).
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] = b[i - 1] === a[j - 1]
        ? matrix[i - 1][j - 1]
        : Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
    }
  }
  return matrix[b.length][a.length];
}

// Retourne le domaine corrigé si une faute de frappe évidente est détectée
// (distance 1 ou 2 avec un domaine courant), sinon null.
function suggestEmail(email) {
  const at = email.lastIndexOf('@');
  if (at < 1) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase();
  if (!domain || COMMON_DOMAINS.includes(domain)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const d of COMMON_DOMAINS) {
    // Seuil : distance max = 2 (on évite les faux positifs sur des domaines
    // exotiques mais légitimes type "mondomaine.fr")
    const dist = levenshtein(domain, d);
    if (dist < bestDist && dist > 0 && dist <= 2) {
      // Exige que la longueur soit proche (évite "a.fr" → "gmail.com")
      if (Math.abs(domain.length - d.length) <= 2) {
        bestDist = dist;
        best = d;
      }
    }
  }
  return best ? `${local}@${best}` : null;
}

// null si valide, sinon une clé d'erreur ('email' | 'emailDisposable' | { key:'emailTypo', suggestion })
function validateEmail(email) {
  const v = email.trim().toLowerCase();
  if (!EMAIL_RE.test(v)) return { key: 'email' };
  // Pas de .. consécutifs
  if (v.includes('..')) return { key: 'email' };
  const domain = v.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) return { key: 'emailDisposable' };
  const suggestion = suggestEmail(v);
  if (suggestion) return { key: 'emailTypo', suggestion };
  return null;
}

// null si valide (ou vide, car champ optionnel), sinon 'phoneInvalid'
function validatePhone(phone) {
  const raw = phone.trim();
  if (!raw) return null; // optionnel
  // Strip spaces, dashes, dots, parentheses — on garde juste + et chiffres
  const cleaned = raw.replace(/[\s.\-()]/g, '');
  // Format E.164 restreint : "+" + 10 à 12 chiffres (indicatif 1-3 + local 9)
  if (!/^\+\d{10,12}$/.test(cleaned)) return 'phoneInvalid';
  return null;
}

const INITIAL_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  institution: '',
  study_level: '',
  field_of_study: '',
  city: '',
  arrival_year: '',
  motivation: '',
  referral_source: '',
  consent_privacy: false,
  consent_newsletter: false,
};

export default function Join({ navigate }) {
  const { t, language } = useLanguage();
  useScrollReveal();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  // Statut initial :
  //  - ?preview=trap dans l'URL → écran bloqué (utile pour tester)
  //  - localStorage contient une marque de ban < 24h → écran bloqué (récidive)
  const initialStatus = (() => {
    if (typeof window === 'undefined') return 'idle';
    const isPreview = new URLSearchParams(window.location.search).get('preview') === 'trap';
    if (isPreview || isBanned()) return 'blocked';
    return 'idle';
  })();
  const [status, setStatus] = useState(initialStatus); // idle | submitting | success | error | blocked

  // --- Anti-spam silencieux ---
  // 1) Champ leurre invisible. Un humain ne le voit jamais (positionné hors écran
  //    + tabindex -1). Un bot naïf remplit tous les champs qu'il trouve → il
  //    tombe dans le piège et on l'envoie sur l'écran "blocked" (purement
  //    cosmétique, mais il ne touche pas la base).
  // 2) Timer : un humain met au minimum 3s à remplir 3 étapes. Soumission plus
  //    rapide = script. Même traitement.
  const [decoyValue, setDecoyValue] = useState('');
  const mountedAtRef = useRef(Date.now());
  useEffect(() => { mountedAtRef.current = Date.now(); }, []);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    // Clear any lingering submission error banner as soon as user edits
    if (status === 'error') setStatus('idle');
  };

  const validateStep = (currentStep) => {
    const e = {};
    if (currentStep === 1) {
      if (!form.first_name.trim()) e.first_name = t('join.errors.required');
      if (!form.last_name.trim()) e.last_name = t('join.errors.required');
      if (!form.email.trim()) {
        e.email = t('join.errors.required');
      } else {
        const emailErr = validateEmail(form.email);
        if (emailErr) {
          if (emailErr.key === 'emailTypo') {
            e.email = t('join.errors.emailTypo').replace('{suggestion}', emailErr.suggestion);
          } else {
            e.email = t(`join.errors.${emailErr.key}`);
          }
        }
      }
      const phoneErr = validatePhone(form.phone);
      if (phoneErr) e.phone = t(`join.errors.${phoneErr}`);
    }
    if (currentStep === 2) {
      if (!form.institution.trim()) e.institution = t('join.errors.required');
      if (!form.study_level) e.study_level = t('join.errors.required');
      if (form.arrival_year) {
        const year = Number(form.arrival_year);
        const currentYear = new Date().getFullYear();
        if (Number.isNaN(year) || year < 2000 || year > currentYear) {
          e.arrival_year = t('join.errors.arrivalYearInvalid').replace('{year}', currentYear);
        }
      }
    }
    if (currentStep === 3) {
      if (!form.motivation.trim()) e.motivation = t('join.errors.required');
      else if (form.motivation.trim().length < 10)
        e.motivation = t('join.errors.motivationTooShort');
      if (!form.consent_privacy)
        e.consent_privacy = t('join.errors.consentRequired');
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      haptic('tap');
      setStep((s) => Math.min(s + 1, STEP_COUNT));
    } else {
      haptic('error');
    }
  };

  const handleBack = () => {
    haptic('tap');
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!validateStep(3)) return;

    // ----- Filtres anti-spam -----
    // Le champ leurre est rempli → c'est un bot. On bascule sur l'écran "blocked"
    // (rien n'est envoyé à Supabase) et on pose un flag localStorage pour que
    // toute future visite de /join depuis ce navigateur retombe direct dans le
    // piège pendant 24h — pas de 2e chance.
    if (decoyValue.trim() !== '') {
      console.warn('[Join] leurre déclenché, requête bloquée');
      markBanned();
      setStatus('blocked');
      return;
    }
    // Soumission en moins de 3s depuis le montage : très probablement un script.
    const elapsed = Date.now() - mountedAtRef.current;
    if (elapsed < 3000) {
      console.warn('[Join] soumission trop rapide :', elapsed, 'ms');
      markBanned();
      setStatus('blocked');
      return;
    }

    setStatus('submitting');

    // Appel de l'Edge Function `membership-submit` (proxy anti-spam).
    // Depuis la migration 006, la table `membership_applications` n'accepte
    // plus d'INSERT public — tout passe par cette fonction qui valide,
    // rate-limite par IP hashée, et insert via service_role.
    // On passe aussi `elapsed_ms` + `website` (leurre) pour la défense serveur :
    // même si quelqu'un appelle l'endpoint directement avec curl, le honeypot
    // et le timer serveur bloquent.
    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || null,
      institution: form.institution.trim(),
      study_level: form.study_level,
      field_of_study: form.field_of_study.trim() || null,
      city: form.city.trim() || null,
      arrival_year: form.arrival_year ? Number(form.arrival_year) : null,
      motivation: form.motivation.trim(),
      referral_source: form.referral_source || null,
      consent_privacy: form.consent_privacy,
      consent_newsletter: form.consent_newsletter,
      locale: language,
      // Défenses serveur
      website: decoyValue,
      elapsed_ms: elapsed,
    };

    const { data, error } = await supabase.functions.invoke('membership-submit', {
      body: payload,
    });

    if (error) {
      console.error('[Join] edge function error:', error);
      haptic('error');
      setStatus('error');
      return;
    }

    if (data?.error) {
      // Rate limit / validation serveur → traite comme erreur classique
      console.warn('[Join] submission rejected:', data.error);
      haptic('error');
      setStatus('error');
      return;
    }

    celebrate({ count: 180, duration: 3500 }); // plus long pour l'adhésion — gros événement
    setStatus('success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ---------- Écran "bot détecté" (humour) ----------
  // Pas de données envoyées, juste un écran volontairement absurde pour faire
  // perdre du temps au bot / au script. Un bouton d'évasion est prévu au cas où
  // un humain serait faussement détecté (ex. gestionnaire de mots de passe
  // trop zélé qui remplit le champ leurre).
  if (status === 'blocked') {
    return (
      <BotTrapScreen
        onEscape={() => {
          clearBan();
          setDecoyValue('');
          setStatus('idle');
          mountedAtRef.current = Date.now();
          // Retire ?preview=trap de l'URL sinon on retombe dans le piège au refresh
          if (typeof window !== 'undefined' && window.location.search.includes('preview=trap')) {
            window.history.replaceState({}, '', '/join');
          }
        }}
      />
    );
  }

  // ---------- Success screen ----------
  if (status === 'success') {
    return (
      <div className="pt-10 min-h-screen animate-fade-in">
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-xl mx-auto text-center">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border-4 border-emerald-500 mb-8 animate-scale-in">
              <CheckCircle2 size={56} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mb-4">
              {t('join.successTitle')}
            </h1>
            <p className="text-lg text-stone-600 dark:text-stone-300 mb-8 leading-relaxed">
              {t('join.successDesc')}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate('home')}
                className="px-8 py-4 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all shadow-xl press"
              >
                {t('join.successCta')}
              </button>
              <a
                href="https://www.instagram.com/aem_paca?igsh=MXN1cXJxNHRoajNqaQ=="
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-4 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded-lg font-semibold hover:border-yellow-600 transition-all flex items-center justify-center gap-2 press"
              >
                <Instagram size={18} />
                Instagram
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Form ----------
  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mb-3 reveal">
              {t('join.title')}
            </h1>
            <p className="text-stone-600 dark:text-stone-300 reveal reveal-delay-1">
              {t('join.subtitle')}
            </p>
          </div>

          {/* Progress */}
          <StepProgress step={step} t={t} />

          {/* Form card */}
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-2xl shadow-lg p-6 md:p-10"
            noValidate
          >
            {/* Champ leurre : hors écran + tabindex -1 + aria-hidden. Les humains
                ne le voient jamais ; les bots qui remplissent aveuglément tombent
                dedans. On laisse volontairement name="website" parce que c'est
                un nom standard que les bots adorent remplir. */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' }}>
              <label htmlFor="website-url">
                Ne pas remplir ce champ
                <input
                  id="website-url"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={decoyValue}
                  onChange={(e) => setDecoyValue(e.target.value)}
                />
              </label>
            </div>

            {step === 1 && (
              <Step1 form={form} update={update} errors={errors} t={t} />
            )}
            {step === 2 && (
              <Step2 form={form} update={update} errors={errors} t={t} />
            )}
            {step === 3 && (
              <Step3 form={form} update={update} errors={errors} t={t} />
            )}

            {/* Error banner (on submit failure) */}
            {status === 'error' && (
              <div className="mt-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex gap-3 items-start">
                <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm">
                  <p className="font-bold text-red-900 dark:text-red-200">
                    {t('join.errorTitle')}
                  </p>
                  <p className="text-red-700 dark:text-red-300 mt-1">
                    {t('join.errorDesc')}
                  </p>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between mt-8 pt-6 border-t border-stone-200 dark:border-stone-700">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={status === 'submitting'}
                  className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 font-semibold hover:bg-stone-50 dark:hover:bg-stone-700 transition-all disabled:opacity-50 press"
                >
                  <ArrowLeft size={18} />
                  {t('join.back')}
                </button>
              ) : (
                <span />
              )}

              {step < STEP_COUNT ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white font-semibold shadow-lg shadow-emerald-900/20 transition-all press"
                >
                  {t('join.next')}
                  <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold shadow-lg shadow-red-700/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed press"
                >
                  {status === 'submitting' ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      {t('join.submitting')}
                    </>
                  ) : (
                    <>
                      {t('join.submit')}
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>

          <ZelligeDivider />
        </div>
      </div>
    </div>
  );
}

/* ---------- Progress bar ---------- */
function StepProgress({ step, t }) {
  const steps = [
    { n: 1, icon: User, label: t('join.step1Title') },
    { n: 2, icon: GraduationCap, label: t('join.step2Title') },
    { n: 3, icon: Heart, label: t('join.step3Title') },
  ];

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isActive = s.n === step;
          const isDone = s.n < step;
          return (
            <React.Fragment key={s.n}>
              <div className="flex flex-col items-center flex-shrink-0">
                <div
                  className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isActive
                      ? 'bg-emerald-900 text-white scale-110 shadow-lg ring-4 ring-yellow-500/30'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-200 dark:bg-stone-700 text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 size={20} /> : <Icon size={20} />}
                </div>
                <span
                  className={`hidden md:block mt-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'text-emerald-900 dark:text-yellow-400'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div className="flex-1 h-1 mx-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r from-emerald-600 to-yellow-500 transition-all duration-500 ${
                      s.n < step ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <p className="text-center text-xs text-stone-500 dark:text-stone-400 uppercase tracking-widest font-semibold">
        {t('join.step')} {step} {t('join.of')} {STEP_COUNT}
      </p>
    </div>
  );
}

/* ---------- Shared UI bits ---------- */
function Label({ htmlFor, children, required = false, optional = false }) {
  // Local hook import instead of prop-drilling `t` through every step
  const { t } = useLanguage();
  return (
    <label
      htmlFor={htmlFor}
      className="block text-sm font-semibold text-stone-700 dark:text-stone-200 mb-1.5"
    >
      {children}
      {required && <span className="text-red-600 ml-1">*</span>}
      {optional && (
        <span className="text-stone-400 font-normal ml-1.5 text-xs">
          ({t('join.optional')})
        </span>
      )}
    </label>
  );
}

const inputBase =
  'w-full px-4 py-3 rounded-lg border bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all';

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
      <AlertCircle size={12} />
      {error}
    </p>
  );
}

/* ---------- Step 1: Identity ---------- */
function Step1({ form, update, errors, t }) {
  return (
    <div className="space-y-5 animate-fade-in">
      <StepHeader icon={User} title={t('join.step1Title')} />

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="first_name" required>{t('join.firstName')}</Label>
          <input
            id="first_name"
            type="text"
            autoComplete="given-name"
            value={form.first_name}
            onChange={(e) => update('first_name', e.target.value)}
            className={`${inputBase} ${errors.first_name ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
          />
          <FieldError error={errors.first_name} />
        </div>
        <div>
          <Label htmlFor="last_name" required>{t('join.lastName')}</Label>
          <input
            id="last_name"
            type="text"
            autoComplete="family-name"
            value={form.last_name}
            onChange={(e) => update('last_name', e.target.value)}
            className={`${inputBase} ${errors.last_name ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
          />
          <FieldError error={errors.last_name} />
        </div>
      </div>

      <div>
        <Label htmlFor="email" required>{t('join.email')}</Label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          className={`${inputBase} ${errors.email ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
        />
        <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
          {t('join.emailHelp')}
        </p>
        <FieldError error={errors.email} />
      </div>

      <div>
        <Label htmlFor="phone" optional>{t('join.phone')}</Label>
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+33 6 12 34 56 78"
          value={form.phone}
          onChange={(e) => update('phone', e.target.value)}
          className={`${inputBase} ${errors.phone ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
        />
        <FieldError error={errors.phone} />
      </div>
    </div>
  );
}

/* ---------- Step 2: Academic ---------- */
function Step2({ form, update, errors, t }) {
  const levelKeys = ['l1', 'l2', 'l3', 'm1', 'm2', 'phd', 'other'];
  const currentYear = new Date().getFullYear();
  return (
    <div className="space-y-5 animate-fade-in">
      <StepHeader icon={GraduationCap} title={t('join.step2Title')} />

      <div>
        <Label htmlFor="institution" required>{t('join.institution')}</Label>
        <input
          id="institution"
          type="text"
          placeholder={t('join.institutionPlaceholder')}
          value={form.institution}
          onChange={(e) => update('institution', e.target.value)}
          className={`${inputBase} ${errors.institution ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
        />
        <FieldError error={errors.institution} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="study_level" required>{t('join.studyLevel')}</Label>
          <select
            id="study_level"
            value={form.study_level}
            onChange={(e) => update('study_level', e.target.value)}
            className={`${inputBase} ${errors.study_level ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
          >
            <option value="">—</option>
            {levelKeys.map((k) => (
              <option key={k} value={k}>
                {t(`join.studyLevelOptions.${k}`)}
              </option>
            ))}
          </select>
          <FieldError error={errors.study_level} />
        </div>
        <div>
          <Label htmlFor="field_of_study" optional>{t('join.fieldOfStudy')}</Label>
          <input
            id="field_of_study"
            type="text"
            value={form.field_of_study}
            onChange={(e) => update('field_of_study', e.target.value)}
            className={`${inputBase} border-stone-300 dark:border-stone-600`}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="city" optional>{t('join.city')}</Label>
          <input
            id="city"
            type="text"
            placeholder="Nice"
            value={form.city}
            onChange={(e) => update('city', e.target.value)}
            className={`${inputBase} border-stone-300 dark:border-stone-600`}
          />
        </div>
        <div>
          <Label htmlFor="arrival_year" optional>{t('join.arrivalYear')}</Label>
          <input
            id="arrival_year"
            type="number"
            inputMode="numeric"
            min="2000"
            max={currentYear}
            placeholder={`ex : ${currentYear}`}
            value={form.arrival_year}
            onChange={(e) => update('arrival_year', e.target.value)}
            className={`${inputBase} ${errors.arrival_year ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
          />
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            {t('join.arrivalYearHelp')}
          </p>
          <FieldError error={errors.arrival_year} />
        </div>
      </div>
    </div>
  );
}

/* ---------- Step 3: Motivation + Consent ---------- */
function Step3({ form, update, errors, t }) {
  const referralKeys = ['instagram', 'word', 'friend', 'university', 'search', 'other'];
  return (
    <div className="space-y-5 animate-fade-in">
      <StepHeader icon={Heart} title={t('join.step3Title')} />

      <div>
        <Label htmlFor="motivation" required>{t('join.motivation')}</Label>
        <textarea
          id="motivation"
          rows={5}
          placeholder={t('join.motivationPlaceholder')}
          value={form.motivation}
          onChange={(e) => update('motivation', e.target.value)}
          className={`${inputBase} resize-none ${errors.motivation ? 'border-red-500' : 'border-stone-300 dark:border-stone-600'}`}
        />
        <div className="flex justify-between items-center mt-1.5">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {t('join.motivationHelp')}
          </p>
          <p className="text-xs text-stone-400">
            {form.motivation.length}/2000
          </p>
        </div>
        <FieldError error={errors.motivation} />
      </div>

      <div>
        <Label htmlFor="referral_source" optional>{t('join.referral')}</Label>
        <select
          id="referral_source"
          value={form.referral_source}
          onChange={(e) => update('referral_source', e.target.value)}
          className={`${inputBase} border-stone-300 dark:border-stone-600`}
        >
          <option value="">—</option>
          {referralKeys.map((k) => (
            <option key={k} value={k}>
              {t(`join.referralOptions.${k}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="pt-4 space-y-3 border-t border-stone-200 dark:border-stone-700">
        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={form.consent_privacy}
            onChange={(e) => update('consent_privacy', e.target.checked)}
            className="mt-1 w-5 h-5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <span className="text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
            {t('join.consentPrivacy')}{' '}
            <span className="text-red-600">*</span>
          </span>
        </label>
        <FieldError error={errors.consent_privacy} />

        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={form.consent_newsletter}
            onChange={(e) => update('consent_newsletter', e.target.checked)}
            className="mt-1 w-5 h-5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <span className="text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
            {t('join.consentNewsletter')}
          </span>
        </label>
      </div>
    </div>
  );
}

function StepHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-3 mb-2">
      <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-900 dark:text-yellow-400 flex items-center justify-center flex-shrink-0">
        <Icon size={20} />
      </div>
      <h2 className="text-xl md:text-2xl font-serif font-bold text-stone-800 dark:text-stone-100">
        {title}
      </h2>
    </div>
  );
}

/* ------------------------------------------------------------------
   Écran de "vengeance" pour les bots détectés.
   Volontairement absurde / drôle / flippant. Zéro donnée envoyée.
   Inclut une échappatoire pour les (rares) humains faux-positifs.
------------------------------------------------------------------- */
function BotTrapScreen({ onEscape }) {
  // Compteur fake qui ne descendra jamais vraiment à zéro (≈ 7 milliards de secondes)
  const [seconds, setSeconds] = useState(7_777_777_777);
  const [glitchCount, setGlitchCount] = useState(0);

  useEffect(() => {
    const tick = setInterval(() => setSeconds((s) => s - 1), 1000);
    const glitch = setInterval(() => setGlitchCount((c) => c + 1), 220);
    return () => { clearInterval(tick); clearInterval(glitch); };
  }, []);

  // IP et user-agent déformés pour le style "rapport de sécurité"
  const fakeIp = '6.6.6.' + (glitchCount % 255);
  const fakeHash = 'SHA-∞::' + Math.abs(Math.sin(glitchCount) * 1e16).toString(16).slice(0, 16).toUpperCase();

  const formatYears = (s) => {
    const years = Math.floor(s / (365 * 24 * 3600));
    return years.toLocaleString('fr-FR');
  };

  return (
    <div className="min-h-screen bg-black text-red-500 font-mono overflow-hidden relative">
      {/* scanlines effect */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,0,0,0.15) 0px, rgba(255,0,0,0.15) 1px, transparent 1px, transparent 3px)',
        }}
      />

      <div className="container mx-auto px-4 py-16 relative z-10 max-w-3xl">
        {/* Header glitch */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center gap-3 mb-6">
            <ShieldAlert size={48} className="animate-pulse" />
            <Skull size={48} className={glitchCount % 2 ? 'rotate-6' : '-rotate-6'} />
            <ShieldAlert size={48} className="animate-pulse" />
          </div>
          <h1
            className={`text-5xl md:text-7xl font-black tracking-widest mb-3 ${
              glitchCount % 3 === 0 ? 'translate-x-0.5' : glitchCount % 3 === 1 ? '-translate-x-0.5' : ''
            } transition-transform`}
            style={{ textShadow: '3px 0 #00ffff, -3px 0 #ff00ff' }}
          >
            ACCÈS REFUSÉ
          </h1>
          <p className="text-yellow-400 text-sm md:text-base tracking-widest uppercase">
            &gt; Activité automatisée détectée_
          </p>
        </div>

        {/* Terminal block */}
        <div className="bg-red-950/40 border border-red-700 rounded-sm p-6 md:p-8 space-y-4 text-sm md:text-base leading-relaxed shadow-[0_0_40px_rgba(239,68,68,0.3)]">
          <div className="flex items-start gap-2">
            <span className="text-red-400">[!]</span>
            <p>
              <span className="text-yellow-400">ERREUR 403.1415926535</span> — piège anti-bot déclenché.
              Ta requête a été interceptée par le protocole <span className="text-cyan-400">ZELLIGE-9</span>.
            </p>
          </div>

          <div className="flex items-start gap-2">
            <span className="text-red-400">[!]</span>
            <p>
              Tu as rempli un champ qui n'existe pas pour les humains. Félicitations,
              tu viens de te dénoncer tout seul. 🎉
            </p>
          </div>

          <div className="flex items-start gap-2">
            <span className="text-red-400">[!]</span>
            <p>
              Par mesure de rétorsion, tu es désormais prisonnier de cette page
              pendant <span className="text-yellow-400 font-bold tabular-nums">{formatYears(seconds)} années</span>.
              Patience, c'est bientôt fini.
            </p>
          </div>

          <div className="border-t border-red-800 pt-4 mt-6 grid sm:grid-cols-2 gap-3 text-xs">
            <TrapStat icon={Wifi} label="IP présumée" value={fakeIp} />
            <TrapStat icon={Cpu} label="Empreinte" value={fakeHash} />
            <TrapStat label="Niveau de honte" value="9.87 / 10" />
            <TrapStat label="Coefficient de bot" value="MAXIMUM" />
            <TrapStat label="Karma restant" value="−∞" />
            <TrapStat label="Protocole" value="ZELLIGE-9 actif" />
          </div>

          <div className="border-t border-red-800 pt-4 mt-4">
            <p className="text-yellow-400 animate-pulse text-center tracking-widest text-xs">
              &gt; Compte à rebours : <span className="font-bold tabular-nums">{seconds.toLocaleString('fr-FR')}</span> s_
            </p>
          </div>
        </div>

        {/* Fake console log */}
        <div className="mt-6 text-xs text-red-400/70 space-y-1 font-mono">
          <p>&gt; tracing request origin...</p>
          <p>&gt; analyzing behavioral fingerprint...</p>
          <p>&gt; cross-referencing bot database...</p>
          <p className="text-yellow-400">&gt; MATCH FOUND — locking terminal forever_</p>
          <p className="text-red-500">&gt; au revoir 👋</p>
        </div>

        {/* Escape hatch for accidental humans (small, discreet) */}
        <div className="mt-12 text-center">
          <p className="text-stone-500 text-xs mb-3">
            Tu es un humain et tu es tombé ici par erreur ?
          </p>
          <button
            onClick={onEscape}
            className="text-stone-400 hover:text-white underline underline-offset-4 decoration-stone-600 hover:decoration-white text-xs transition-colors"
          >
            Prouver que je suis humain et réessayer
          </button>
        </div>
      </div>
    </div>
  );
}

function TrapStat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2">
      {Icon && <Icon size={14} className="text-red-400 flex-shrink-0" />}
      <span className="text-red-400/80">{label} :</span>
      <span className="text-yellow-400 font-bold truncate">{value}</span>
    </div>
  );
}

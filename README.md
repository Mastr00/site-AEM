<h1 align="center">AEM Nice-PACA</h1>

<p align="center">
  Official website and member-management platform for the Association des Étudiants Marocains de Nice-PACA.
</p>

<p align="center">
  <img alt="Build" src="https://img.shields.io/badge/build-passing-brightgreen" />
  <img alt="React" src="https://img.shields.io/badge/React-18.3-61dafb?logo=react&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5.4-646cff?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-3.4-38bdf8?logo=tailwindcss&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-2.103-3ecf8e?logo=supabase&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-deployed-black?logo=vercel&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue" />
</p>

<p align="center">
  <a href="https://aemnicepaca.com"><strong>Live site → aemnicepaca.com</strong></a>
</p>

---

## Overview

AEM Nice-PACA is the public-facing site and back-office of the Moroccan students' association of the Nice / Provence-Alpes-Côte d'Azur region. It serves three audiences from a single codebase: prospective members who discover the association and submit applications, the wider community that subscribes to events and newsletters, and the association board that reviews applications, manages campaigns, and issues membership invoices. The stack is intentionally lean — a [React](https://react.dev) single-page application built with [Vite](https://vitejs.dev), backed by a [Supabase](https://supabase.com) Postgres instance with Row-Level Security and Deno-based Edge Functions, and shipped on [Vercel](https://vercel.com) behind a strict Content Security Policy.

## Features

- Public site with localized content in **French, English and Arabic** (with RTL support).
- **Light / dark theme** with system-preference detection and persistence.
- **Membership application flow** with consent capture, server-side honeypot, time-trap, and per-IP rate limiting.
- **Double opt-in newsletter** (subscribe → email confirmation → unsubscribe one-click), with campaign authoring and broadcast from the admin panel.
- **Events calendar** with public listings managed from the admin.
- **Admin dashboard** (lazy-loaded, ~250 KB chunk) gated by Supabase magic-link PKCE auth and an email allow-list, with realtime updates on new applications.
- **Invoice generation** as client-side PDFs via [`jspdf`](https://github.com/parallax/jsPDF) + [`jspdf-autotable`](https://github.com/simonbengtsson/jsPDF-AutoTable).
- **Open Graph image pipeline**: an SVG source is rasterized to PNG/JPG at build time so social previews render on every platform.
- Hardened HTTP response headers (CSP, HSTS, X-Frame-Options, Permissions-Policy) set at the edge by Vercel.

## Tech Stack

| Layer              | Technology                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------- |
| UI framework       | [React 18.3.1](https://react.dev)                                                            |
| Build tool         | [Vite 5.4.11](https://vitejs.dev) with [`@vitejs/plugin-react`](https://github.com/vitejs/vite-plugin-react) 4.3.4 |
| Styling            | [Tailwind CSS 3.4.1](https://tailwindcss.com) + [PostCSS 8.5.6](https://postcss.org) + [Autoprefixer 10.4.24](https://github.com/postcss/autoprefixer) |
| Icons              | [lucide-react 0.563.0](https://lucide.dev)                                                   |
| Database & auth    | [Supabase JS 2.103.3](https://supabase.com/docs/reference/javascript) (Postgres + Row-Level Security + PKCE magic-link) |
| Serverless runtime | [Supabase Edge Functions](https://supabase.com/docs/guides/functions) (Deno)                 |
| Transactional mail | [Resend](https://resend.com) (via Edge Functions)                                            |
| Contact forms      | [EmailJS 4.3.3](https://www.emailjs.com) and [Formspree](https://formspree.io)               |
| PDF generation     | [jsPDF 4.2.1](https://github.com/parallax/jsPDF) + [jspdf-autotable 5.0.7](https://github.com/simonbengtsson/jsPDF-AutoTable) |
| Analytics          | [@vercel/analytics 2.0.1](https://vercel.com/docs/analytics) + [@vercel/speed-insights 2.0.0](https://vercel.com/docs/speed-insights) |
| OG image rasterizer| [@resvg/resvg-js 2.6.2](https://github.com/yisibl/resvg-js)                                  |
| Hosting & edge     | [Vercel](https://vercel.com)                                                                 |

## Architecture

```
site-AEM/
├── App.jsx                        # Root component, path↔page router, providers
├── main.jsx                       # React entry point
├── index.html                     # Static shell + meta / OG tags
├── index.css                      # Tailwind layers + global custom CSS
├── vite.config.js                 # Vite config (port 5173, React plugin)
├── tailwind.config.js             # Theme tokens (emerald / yellow / stone)
├── postcss.config.js
├── vercel.json                    # Build, SPA rewrites, security headers
│
├── pages/                         # Route-level components
│   ├── Home.jsx  About.jsx  Events.jsx  Contact.jsx
│   ├── Legal.jsx  Join.jsx  Admin.jsx  (lazy)
│   ├── NewsletterConfirm.jsx  NewsletterUnsubscribe.jsx
│   └── NotFound.jsx
│
├── components/
│   ├── admin/                     # CampaignsView, EventsView, InvoicesView
│   ├── layout/                    # Navbar, Footer, BottomNav
│   └── ui/                        # EventCard, FAQ, Newsletter, ZelligeDivider…
│
├── src/
│   ├── contexts/                  # LanguageContext, ThemeContext
│   ├── components/                # Shared cross-cutting components
│   ├── hooks/                     # Custom React hooks
│   ├── lib/
│   │   ├── supabase.js            # Supabase client + admin allow-list
│   │   ├── invoicePdf.js          # jsPDF invoice template
│   │   └── feedback.js
│   └── locales/                   # fr.json · en.json · ar.json (i18n strings)
│
├── supabase/
│   ├── migrations/                # 002 → 009 (RLS, newsletter, lockdown, invoices…)
│   └── functions/                 # Deno Edge Functions
│       ├── membership-submit
│       ├── newsletter-subscribe
│       ├── newsletter-confirm
│       ├── newsletter-confirm-send
│       ├── newsletter-send
│       └── newsletter-unsubscribe
│
├── scripts/
│   ├── build-og.mjs               # Rasterize OG image (SVG → PNG/JPG), runs in prebuild
│   └── deploy-security.mjs        # One-shot deployer for the security lockdown
│
├── public/                        # Static assets served as-is
└── assets/                        # Imported / processed assets
```

### Request flow (membership application)

```
┌──────────────┐  POST  ┌──────────────────────────┐  service_role  ┌──────────────┐
│ Browser /    │ ─────► │ Edge Function            │ ─────────────► │  Postgres    │
│ Join page    │        │ membership-submit (Deno) │                │ (RLS locked) │
└──────────────┘        └──────────────────────────┘                └──────────────┘
        ▲                          │
        │                          ├─ CORS allow-list
        │                          ├─ Honeypot field check
        │                          ├─ Submit-time guard (< 3 s → drop)
        │                          ├─ Per-IP rate limit (2/min, 5/h, hashed IP)
        │                          ├─ Typed field validation
        │                          └─ Global kill-switch (30 applications/h)
        │
        └──── 200 OK (silent on rejection to avoid probing)
```

The same hardening pattern is applied to the newsletter Edge Functions. The browser never holds the `service_role` key — it only ships the publishable (anon) key, which can only INSERT into a small set of tables under RLS, and only POST to the Edge Functions.

## Getting Started

### Prerequisites

| Tool         | Minimum version | Purpose                                |
| ------------ | --------------- | -------------------------------------- |
| Node.js      | `>= 18.17`      | Vite 5 / Tailwind 3 / build scripts    |
| npm          | `>= 9`          | Dependency management                  |
| Supabase CLI | latest          | Edge Functions deploy & DB migrations (used via `npx supabase`) |

### Install

```bash
git clone https://github.com/<your-org>/site-AEM.git
cd site-AEM
npm install
npm run dev
```

The dev server starts on [http://localhost:5173](http://localhost:5173) and opens your browser automatically.

### Environment variables

Create a `.env.local` file at the project root.

#### Frontend (Vite — exposed to the browser, must be safe to ship)

| Variable                          | Scope    | Description                                                                                                                       |
| --------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`               | client   | Supabase project URL. Optional — a default is hard-coded in [src/lib/supabase.js](src/lib/supabase.js) for the production project. |
| `VITE_SUPABASE_PUBLISHABLE_KEY`   | client   | Supabase publishable (anon) key. Safe to expose; all access is guarded by Row-Level Security.                                    |

#### Edge Functions (Supabase secrets — server-side only, **never** prefix with `VITE_`)

| Variable                     | Scope        | Description                                                                                |
| ---------------------------- | ------------ | ------------------------------------------------------------------------------------------ |
| `SUPABASE_URL`               | edge runtime | Auto-injected by Supabase. Do not set manually.                                            |
| `SUPABASE_SERVICE_ROLE_KEY`  | edge runtime | Auto-injected by Supabase. Do not set manually. Bypasses RLS — used by Edge Functions only.|
| `RATE_LIMIT_SALT`            | secret       | Salt used to hash client IPs before storing them for rate limiting. Falls back to `app_settings.rate_limit_salt` if absent. |
| `RESEND_API_KEY`             | secret       | API key for [Resend](https://resend.com), used to send transactional and newsletter emails. |
| `FROM_EMAIL`                 | secret       | Verified sender address used as the `From` header.                                         |
| `PUBLIC_SITE_URL`            | secret       | Public site origin (e.g. `https://aemnicepaca.com`) used to build confirmation / unsubscribe links. |

Set Edge Function secrets with:

```bash
npx supabase secrets set RESEND_API_KEY=... FROM_EMAIL=... PUBLIC_SITE_URL=https://aemnicepaca.com
```

## Available Scripts

| Script                       | Description                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run dev`                | Start the Vite dev server on port 5173 with HMR.                                                  |
| `npm run build`              | Production build to `dist/`. Runs `prebuild` first.                                               |
| `npm run prebuild`           | Regenerates the Open Graph PNG/JPG from the SVG source. Triggered automatically before `build`.   |
| `npm run preview`            | Serves the production build locally for smoke tests.                                              |
| `npm run og:build`           | Rebuilds the OG image on demand without touching the rest of the bundle.                          |
| `npm run deploy:security`    | One-shot deployer: applies the lockdown migration, deploys the security-critical Edge Functions, and provisions `RATE_LIMIT_SALT` if missing. |

## Testing

No automated test suite is bundled today. The recommended pre-release workflow is:

```bash
npm run build && npm run preview
```

then exercise the membership form, the newsletter double opt-in, and the `/admin` magic-link sign-in on the preview build.

## Deployment

The project is deployed on [Vercel](https://vercel.com). The frontend and the Supabase backend are deployed independently.

### Frontend (Vercel)

1. Import the repository on Vercel — the [vercel.json](vercel.json) at the repo root configures the framework (`vite`), build command, output directory, SPA rewrites and security headers.
2. In **Project Settings → Environment Variables**, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the *Production* and *Preview* environments (or rely on the hard-coded defaults).
3. Push to `main` — Vercel builds on every push. The `prebuild` step regenerates the OG image, then `vite build` emits `dist/`.

### Backend (Supabase)

1. Authenticate the Supabase CLI once: `npx supabase login`.
2. Link the local repo to the project: `npx supabase link --project-ref <your-ref>`.
3. Push the schema: `npx supabase db push` (applies migrations `002` → `009`).
4. Deploy Edge Functions:

   ```bash
   npx supabase functions deploy membership-submit \
     newsletter-subscribe newsletter-confirm \
     newsletter-confirm-send newsletter-send newsletter-unsubscribe
   ```

5. Configure the secrets listed in the [Environment variables](#environment-variables) section above.

`npm run deploy:security` automates steps 3 and 4 for the security-critical subset.

## Security

Security is enforced in depth, not at a single chokepoint.

- **HTTP response headers** (set at the Vercel edge in [vercel.json](vercel.json)): strict Content-Security-Policy (no inline scripts beyond what Vercel injects, allow-listed connect sources for Supabase, Formspree and Vercel telemetry), `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a restrictive `Permissions-Policy` that disables camera, microphone, geolocation, payment, USB and motion sensors.
- **Database lockdown** (migration `006`): public `INSERT` is removed from `membership_applications`; the only path in is the `membership-submit` Edge Function running with `service_role`.
- **Row-Level Security** on every table. Admin-only tables require the caller's email to match a server-side allow-list (see migrations `002` and `003`). The client-side `ADMIN_EMAILS` list in [src/lib/supabase.js](src/lib/supabase.js) only governs UI visibility — the real check lives in Postgres policies.
- **Rate limiting**: per-IP (hashed with `RATE_LIMIT_SALT`) at **2 requests/min and 5/h** on form submissions, plus a global kill-switch capping new applications at **30/h** to absorb burst abuse.
- **Bot defenses**: server-side honeypot field and a minimum form-fill time (sub-3-second submissions are silently dropped).
- **Authentication**: admin sign-in uses Supabase **magic links with PKCE flow** — even an intercepted link cannot be exchanged for a session without the verifier stored in the originating browser.
- **Secrets hygiene**: only the publishable (anon) key ships to the browser. `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` and `RATE_LIMIT_SALT` live exclusively in Supabase Edge Function secrets and are never exposed to the client.
- **Asset cache pinning**: `/assets/*` is served with `Cache-Control: public, max-age=31536000, immutable`, which together with Vite's hashed filenames eliminates stale-bundle attacks.

## License

Released under the [MIT License](LICENSE).

## Contact

**Association des Étudiants Marocains de Nice-PACA**
Website — [aemnicepaca.com](https://aemnicepaca.com)
Email — [aem.nice.contact@gmail.com](mailto:aem.nice.contact@gmail.com)

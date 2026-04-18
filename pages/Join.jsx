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
} from 'lucide-react';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useScrollReveal } from '../src/hooks/useScrollReveal';
import { supabase } from '../src/lib/supabase';
import ZelligeDivider from '../components/ui/ZelligeDivider';

const STEP_COUNT = 3;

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
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error

  // --- Anti-spam (silent) ---
  // 1) Honeypot: hidden field that real users can't see/fill but naive bots do.
  //    If filled, we fake a "success" so the bot doesn't retry and leaves.
  // 2) Time-check: real users need more than 3s to fill 3 steps. Submit earlier
  //    is almost certainly scripted.
  const [honeypot, setHoneypot] = useState('');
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
      if (!form.email.trim()) e.email = t('join.errors.required');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
        e.email = t('join.errors.email');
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
    if (validateStep(step)) setStep((s) => Math.min(s + 1, STEP_COUNT));
  };

  const handleBack = () => setStep((s) => Math.max(s - 1, 1));

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!validateStep(3)) return;

    // ----- Anti-spam gates -----
    // Honeypot filled → bot. Fake success, nothing hits the DB.
    if (honeypot.trim() !== '') {
      console.warn('[Join] honeypot triggered, request dropped');
      setStatus('success');
      return;
    }
    // Form submitted too fast (< 3s since mount). Very likely a script.
    const elapsed = Date.now() - mountedAtRef.current;
    if (elapsed < 3000) {
      console.warn('[Join] submit too fast:', elapsed, 'ms');
      setStatus('success');
      return;
    }

    setStatus('submitting');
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
      user_agent:
        typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 500) : null,
      locale: language,
    };

    const { error } = await supabase
      .from('membership_applications')
      .insert(payload);

    if (error) {
      console.error('[Join] insert error:', error);
      setStatus('error');
    } else {
      setStatus('success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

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
                href="https://instagram.com/aem_nice_paca"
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
            {/* Honeypot — hidden field for bots. Real users never see or focus it. */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' }}>
              <label htmlFor="website-url">
                Ne pas remplir ce champ
                <input
                  id="website-url"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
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
          placeholder="+33 6 __ __ __ __"
          value={form.phone}
          onChange={(e) => update('phone', e.target.value)}
          className={`${inputBase} border-stone-300 dark:border-stone-600`}
        />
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

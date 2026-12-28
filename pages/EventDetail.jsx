import React, { useEffect, useRef, useState } from 'react';
import PrivacyNote from '../components/ui/PrivacyNote';
import { Khatam } from '../components/ui/GeoIcons';
import { IMAGE_BG } from '../components/ui/EventCard';
import { ErrorState } from './Events';
import { useLanguage } from '../src/contexts/LanguageContext';
import { supabase } from '../src/lib/supabase';
import { submitPublicForm } from '../src/lib/publicForms';
import { downloadFile } from '../src/lib/download';
import { haptic } from '../src/lib/feedback';
import {
  directionsUrl, displayDate, displayTime, eventUrl, googleCalendarUrl, icsContent, isUpcoming, matchesSlug,
} from '../src/lib/events';

const linkBtn = 'px-4 py-2.5 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 rounded-md text-sm font-semibold hover:border-emerald-900 dark:hover:border-yellow-400 transition-colors text-center';

/** Page d'un événement : /events/<titre>-<début de l'id> */
export default function EventDetail({ slug, navigate }) {
  const { t, language } = useLanguage();
  const [event, setEvent] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | missing | error
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase.from('events').select('*').eq('published', true).then(({ data, error }) => {
      if (cancelled) return;
      const found = data?.find((e) => matchesSlug(e, slug));
      setEvent(found || null);
      setStatus(error ? 'error' : found ? 'ready' : 'missing');
    });
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    if (!event) return undefined;
    const previous = document.title;
    document.title = `${event.title} | AEM Nice-PACA`;
    return () => { document.title = previous; };
  }, [event]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(eventUrl(event));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t('events.copyLink'), eventUrl(event));
    }
  };

  const upcoming = event && isUpcoming(event);
  const time = event && displayTime(event);
  const gallery = Array.isArray(event?.gallery) ? event.gallery : [];

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 md:px-8 py-12">
        <a
          href="/events"
          onClick={(e) => { e.preventDefault(); navigate('events'); }}
          className="inline-block mb-8 text-sm font-semibold text-emerald-900 dark:text-yellow-400 hover:underline underline-offset-4"
        >
          {t('events.backToList')}
        </a>

        {status === 'loading' && (
          <div className="animate-pulse space-y-5">
            <div className="h-10 max-w-xl bg-stone-200 dark:bg-stone-700 rounded" />
            <div className="h-64 bg-stone-200 dark:bg-stone-700 rounded" />
          </div>
        )}

        {status === 'error' && <ErrorState t={t} onRetry={() => window.location.reload()} />}

        {status === 'missing' && (
          <div className="py-12">
            <Khatam size={40} className="mb-5 text-dore" />
            <h1 className="text-2xl font-serif font-bold text-emerald-900 mb-2">{t('events.missingTitle')}</h1>
            <p className="text-stone-600 dark:text-stone-300">{t('events.missingDesc')}</p>
          </div>
        )}

        {status === 'ready' && (
          <div className="grid lg:grid-cols-[2fr_1fr] gap-10 lg:gap-14 items-start">
            <article>
              <p className="text-red-700 dark:text-red-400 font-medium mb-3">
                <span className="inline-block first-letter:uppercase">{displayDate(event, language)}</span>
                {time && <> · <bdi>{time}</bdi></>}
              </p>
              <h1 className="text-3xl md:text-5xl font-serif font-bold text-emerald-900 mb-3">{event.title}</h1>
              {event.location && <p className="text-lg text-stone-600 dark:text-stone-300">{event.location}</p>}

              {event.cover_image && (
                <div
                  className={`mt-8 h-56 md:h-96 rounded-lg border border-stone-200 dark:border-stone-700 ${IMAGE_BG[event.image_bg] || 'bg-stone-100'} bg-contain bg-center bg-no-repeat`}
                  style={{ backgroundImage: `url("${event.cover_image}")` }}
                />
              )}

              <p dir="auto" className="mt-8 whitespace-pre-line text-stone-700 dark:text-stone-300 leading-relaxed max-w-prose">{event.description}</p>

              {gallery.length > 0 && (
                <section className="mt-12">
                  <h2 className="text-2xl font-serif font-bold text-emerald-900 mb-5">{t('events.photos')}</h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {gallery.map((img, i) => (
                      <img key={img} src={img} alt={`${event.title} (${i + 1})`} loading="lazy" className="w-full aspect-video object-cover rounded bg-stone-100 dark:bg-stone-700" />
                    ))}
                  </div>
                </section>
              )}
            </article>

            <aside className="space-y-6 lg:sticky lg:top-28">
              {upcoming && event.registration_open && <RegisterForm event={event} />}

              {upcoming && (
                <div>
                  <h2 className="text-lg font-serif font-bold text-emerald-900 mb-3">{t('events.practical')}</h2>
                  <div className="flex flex-col gap-2">
                    <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className={linkBtn}>{t('events.googleCalendar')}</a>
                    <button onClick={() => downloadFile('evenement-aem.ics', icsContent(event), 'text/calendar;charset=utf-8')} className={linkBtn}>
                      {t('events.otherCalendar')}
                    </button>
                    {event.location && (
                      <a href={directionsUrl(event.location)} target="_blank" rel="noopener noreferrer" className={linkBtn}>{t('events.directions')}</a>
                    )}
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-lg font-serif font-bold text-emerald-900 mb-3">{t('events.share')}</h2>
                <div className="flex flex-col gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${event.title}, ${displayDate(event, language)}\n${eventUrl(event)}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkBtn}
                  >
                    WhatsApp
                  </a>
                  <button onClick={copyLink} className={linkBtn}>{copied ? t('events.linkCopied') : t('events.copyLink')}</button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

const ERRORS = { full: 'full', closed: 'closed', invalid_email: 'invalidEmail', rate_limit_exceeded: 'tooMany' };

function RegisterForm({ event }) {
  const { t, language } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', website: '' });
  const [state, setState] = useState('idle'); // idle | sending | done
  const [error, setError] = useState('');
  const [left, setLeft] = useState(null);
  const mountedAt = useRef(Date.now());

  const loadPlaces = () => {
    if (!event.capacity) return;
    supabase.rpc('event_places_left', { p_event_id: event.id }).then(({ data }) => {
      setLeft(typeof data === 'number' ? data : null);
    });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(loadPlaces, [event.id]);

  const submit = async (e) => {
    e.preventDefault();
    setState('sending');
    setError('');
    const err = await submitPublicForm('event-register', {
      event_id: event.id, name: form.name.trim(), email: form.email.trim(), website: form.website, locale: language,
    }, mountedAt.current);
    haptic(err ? 'error' : 'success');
    setState(err ? 'idle' : 'done');
    if (err) setError(t(`events.register.${ERRORS[err] || 'failed'}`));
    loadPlaces();
  };

  const input = 'w-full px-4 py-3 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-900/20 focus:border-emerald-900';

  return (
    <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg p-6">
      <h2 className="text-xl font-serif font-bold text-emerald-900 mb-1">{t('events.join')}</h2>

      {state === 'done' ? (
        <p role="status" className="text-stone-700 dark:text-stone-200 mt-3">{t('events.register.done')}</p>
      ) : left === 0 ? (
        <p className="text-stone-700 dark:text-stone-200 mt-3">{t('events.register.full')}</p>
      ) : (
        <form onSubmit={submit} className="space-y-4 mt-3">
          {left !== null && (
            <p className="text-sm text-stone-600 dark:text-stone-300">{t('events.register.left')} <strong>{left}</strong></p>
          )}
          <label className="block">
            <span className="block text-sm font-bold text-stone-700 dark:text-stone-200 mb-1.5">{t('events.register.name')}</span>
            <input required maxLength={120} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
          </label>
          <label className="block">
            <span className="block text-sm font-bold text-stone-700 dark:text-stone-200 mb-1.5">{t('contact.form.email')}</span>
            <input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />
          </label>
          {/* Champ leurre : invisible, seuls les robots le remplissent */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" />
          {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
          <button type="submit" disabled={state === 'sending'} className="w-full py-3.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-md transition-colors disabled:opacity-60">
            {state === 'sending' ? t('contact.form.sending') : t('events.register.submit')}
          </button>
          <PrivacyNote text={t('events.register.privacy')} />
        </form>
      )}
    </div>
  );
}

/** Dates, liens et agenda des événements. */

const TZ = 'Europe/Paris';
const INTL = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-MA' };

/** Date du jour à Nice, au format AAAA-MM-JJ (comparable à event_date). */
export const todayInParis = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());

export const isUpcoming = (event) => !!event.event_date && event.event_date.slice(0, 10) >= todayInParis();

/** « samedi 17 janvier 2027 », dans la langue demandée. */
export const longDate = (isoDate, language = 'fr') =>
  new Date(`${isoDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString(INTL[language], {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

/** En français, le texte saisi par le bureau ; ailleurs, la date traduite. */
export const displayDate = (event, language) =>
  language !== 'fr' && event.event_date ? longDate(event.event_date, language) : event.date_label;

export const displayTime = (event) =>
  [event.start_time, event.end_time].filter(Boolean).map((t) => t.slice(0, 5)).join(' – ');

const slugify = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');

/** Le début de l'id suffit à retrouver l'événement : le lien survit à un changement de titre. */
export const eventSlug = (event) => [slugify(event.title), event.id.slice(0, 8)].filter(Boolean).join('-');
export const eventUrl = (event) => `${window.location.origin}/events/${eventSlug(event)}`;
export const matchesSlug = (event, slug) => event.id.slice(0, 8) === slug.slice(-8);

export const directionsUrl = (location) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`;

/* ---------- Agenda ---------- */

/** Heure de Nice → instant UTC, heure d'été comprise. */
function parisToUtc(date, time) {
  const guess = new Date(`${date}T${time.slice(0, 5)}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(guess).map((p) => [p.type, p.value])
  );
  const shown = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return new Date(2 * guess.getTime() - shown);
}

const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const day = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
const DAY_MS = 86400000;

function calendarRange(event) {
  const date = event.event_date.slice(0, 10);
  if (!event.start_time) {
    const start = new Date(`${date}T00:00:00Z`);
    return { allDay: true, start: day(start), end: day(new Date(start.getTime() + DAY_MS)) };
  }
  const start = parisToUtc(date, event.start_time);
  let end = event.end_time ? parisToUtc(date, event.end_time) : new Date(start.getTime() + 2 * 3600000);
  if (end <= start) end = new Date(end.getTime() + DAY_MS); // se termine après minuit
  return { allDay: false, start: stamp(start), end: stamp(end) };
}

export function googleCalendarUrl(event) {
  const { start, end } = calendarRange(event);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: event.title, dates: `${start}/${end}`,
    location: event.location || '', details: eventUrl(event),
  })}`;
}

export function icsContent(event) {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
  const { allDay, start, end } = calendarRange(event);
  const kind = allDay ? ';VALUE=DATE' : '';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AEM Nice-PACA//Evenements//FR', 'BEGIN:VEVENT',
    `UID:${event.id}@aemnicepaca.com`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART${kind}:${start}`, `DTEND${kind}:${end}`,
    `SUMMARY:${esc(event.title)}`,
    ...(event.location ? [`LOCATION:${esc(event.location)}`] : []),
    `URL:${eventUrl(event)}`, 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

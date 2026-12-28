import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Upload,
  ImageIcon,
  MapPin,
  Save,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Khatam } from '../ui/GeoIcons';
import { supabase } from '../../src/lib/supabase';
import { dangerBtn, logAdminEvent, secondaryBtn } from '../../src/lib/admin';
import { downloadCsv } from '../../src/lib/download';
import { displayTime, eventSlug, isUpcoming, longDate } from '../../src/lib/events';
import { Empty, Loading, Modal, listCls } from './AdminUi';

/* ===========================================================
 *  EventsView — onglet "Événements" du dashboard admin
 *  ---------------------------------------------------------
 *  - Liste des events (drafts + publiés)
 *  - Création / édition via modal
 *  - Upload cover + galerie vers le bucket `event-images`
 *  - Realtime sync via supabase.channel
 * =========================================================== */

const CATEGORY_LABELS = {
  social: 'Social',
  culturel: 'Culturel',
  academique: 'Académique',
};

const IMAGE_BG_OPTIONS = [
  { value: 'white',   label: 'Blanc',   className: 'bg-white' },
  { value: 'stone',   label: 'Pierre',  className: 'bg-stone-100' },
  { value: 'emerald', label: 'Vert',    className: 'bg-emerald-50' },
];

const EMPTY_EVENT = {
  title: '',
  description: '',
  date_label: '',
  event_date: '',
  location: '',
  tag: '',
  category: 'culturel',
  cover_image: '',
  image_bg: 'stone',
  gallery: [],
  published: false,
  start_time: '',
  end_time: '',
  registration_open: false,
  capacity: '',
};

const SITE_URL = 'https://aemnicepaca.com';

/** Copie sans date ni photos : ce sont les deux choses propres à chaque édition. */
const duplicateOf = (event) => ({
  ...event, id: undefined, event_date: '', date_label: '', gallery: [], published: false,
});

/** Brouillon de newsletter, à relire dans l'onglet Campagnes avant l'envoi. */
const announcementOf = (event) => {
  const time = displayTime(event);
  return {
    subject: event.title,
    preheader: [event.date_label, event.location].filter(Boolean).join(', '),
    body_markdown: [
      `# ${event.title}`,
      `**${[event.date_label, time, event.location].filter(Boolean).join(', ')}**`,
      event.description,
      `[${event.registration_open ? 'Je participe' : "Voir l'événement"}](${SITE_URL}/events/${eventSlug(event)})`,
    ].join('\n\n'),
  };
};

/* Upload helper — bucket public, retourne la URL publique */
async function uploadToStorage(file) {
  if (!file) return null;
  // Nom unique pour éviter les collisions + garder l'extension
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const key = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('event-images')
    .upload(key, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from('event-images').getPublicUrl(key);
  return data.publicUrl;
}

export default function EventsView({ adminEmail, pushToast, ready, onAnnounce }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | {} | event
  const [participantsOf, setParticipantsOf] = useState(null);

  /* ---------- Fetch + realtime ---------- */
  const loadEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    } else {
      setEvents(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEvents();
    // Realtime : tout changement (insert/update/delete) dans `events` recharge la liste
    const channel = supabase
      .channel('events-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
        loadEvents();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Actions ---------- */
  const togglePublished = async (event) => {
    const { error } = await supabase
      .from('events')
      .update({ published: !event.published })
      .eq('id', event.id);
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
    } else {
      pushToast?.({
        kind: 'success',
        text: event.published ? 'Événement dépublié' : 'Événement publié',
      });
    }
  };

  const deleteEvent = async (event) => {
    const ok = window.confirm(
      `Supprimer définitivement "${event.title}" ?\n\nCette action est irréversible.`
    );
    if (!ok) return;
    const { error } = await supabase.from('events').delete().eq('id', event.id);
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
    } else {
      pushToast?.({ kind: 'success', text: 'Événement supprimé' });
    }
  };

  /* ---------- Stats ---------- */
  const stats = useMemo(() => ({
    total: events.length,
    published: events.filter((e) => e.published).length,
    drafts: events.filter((e) => !e.published).length,
  }), [events]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 size={32} className="animate-spin mb-3" />
        Chargement des événements…
      </div>
    );
  }

  return (
    <>
      {/* Stats bar + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="grid grid-cols-3 gap-3 flex-1 min-w-0">
          <MiniStat label="Total" value={stats.total} />
          <MiniStat label="Publiés" value={stats.published} />
          <MiniStat label="Brouillons" value={stats.drafts} />
        </div>
        <button
          onClick={() => setEditing({ ...EMPTY_EVENT })}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white font-semibold transition-all press whitespace-nowrap"
        >
          <Plus size={18} />
          Nouvel événement
        </button>
      </div>

      {/* Liste */}
      {events.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-lg border border-dashed border-stone-200 dark:border-stone-700">
          <Khatam className="w-8 h-8 mx-auto mb-4 text-dore" />
          <p className="text-stone-600 dark:text-stone-300 font-medium mb-1">
            Aucun événement pour l'instant
          </p>
          <p className="text-stone-500 text-sm">
            Clique sur "Nouvel événement" pour en créer un.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {events.map((event) => (
            <AdminEventCard
              key={event.id}
              event={event}
              onEdit={() => setEditing(event)}
              onTogglePublished={() => togglePublished(event)}
              onDelete={() => deleteEvent(event)}
              onDuplicate={() => setEditing(duplicateOf(event))}
              onAnnounce={event.published && isUpcoming(event) ? () => onAnnounce(announcementOf(event)) : null}
              onParticipants={ready ? () => setParticipantsOf(event) : null}
            />
          ))}
        </div>
      )}

      {participantsOf && <Participants event={participantsOf} pushToast={pushToast} onClose={() => setParticipantsOf(null)} />}

      {/* Modal édition / création */}
      {editing && (
        <EventForm
          event={editing}
          ready={ready}
          adminEmail={adminEmail}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); pushToast?.({ kind: 'success', text: 'Événement enregistré' }); }}
          onError={(msg) => pushToast?.({ kind: 'error', text: msg })}
        />
      )}
    </>
  );
}

/* ===========================================================
 *  MiniStat — petit cartouche pour la barre de stats
 * =========================================================== */
function MiniStat({ label, value }) {
  return (
    <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 px-4 py-3">
      <div className="text-sm text-stone-600 dark:text-stone-300">{label}</div>
      <div className="text-2xl font-serif font-bold leading-tight text-emerald-900 dark:text-yellow-400">{value}</div>
    </div>
  );
}

/* ===========================================================
 *  Participants — inscrits via « Je participe »
 * =========================================================== */
function Participants({ event, pushToast, onClose }) {
  const [rows, setRows] = useState(null);

  const load = async () => {
    const { data, error } = await supabase
      .from('event_registrations').select('*').eq('event_id', event.id).order('created_at');
    if (error) pushToast?.({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    setRows(data || []);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [event.id]);

  const remove = async (r) => {
    if (!window.confirm(`Retirer ${r.name} de la liste ?`)) return;
    const { error } = await supabase.from('event_registrations').delete().eq('id', r.id);
    if (error) pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
    load();
  };
  const exportCsv = () => {
    downloadCsv('participants', ['Nom', 'Email', 'Inscription'], rows.map((r) => [r.name, r.email, new Date(r.created_at).toLocaleString('fr-FR')]));
    logAdminEvent('export', `Participants de « ${event.title} » (${rows.length})`);
  };

  return (
    <Modal title="Participants" onClose={onClose}>
      <p className="text-stone-700 dark:text-stone-200 mb-4">
        {event.title}
        {rows && <><br /><strong>{rows.length}{event.capacity ? ` / ${event.capacity}` : ''} inscrit{rows.length > 1 ? 's' : ''}</strong></>}
      </p>
      {!rows ? <Loading /> : rows.length === 0 ? (
        <Empty>{event.registration_open ? 'Personne pour le moment.' : 'Les inscriptions ne sont pas ouvertes. Active-les en modifiant l\'événement.'}</Empty>
      ) : (
        <>
          <button onClick={exportCsv} className={`${secondaryBtn} mb-4`}>Exporter la liste</button>
          <ul className={listCls}>
            {rows.map((r) => (
              <li key={r.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-stone-800 dark:text-stone-100 truncate">{r.name}</p>
                  <a href={`mailto:${r.email}`} className="text-sm text-stone-600 dark:text-stone-300 break-all hover:underline">{r.email}</a>
                </div>
                <button onClick={() => remove(r)} className={dangerBtn}>Retirer</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}

/* ===========================================================
 *  AdminEventCard — carte compacte avec actions
 * =========================================================== */
function AdminEventCard({ event, onEdit, onTogglePublished, onDelete, onDuplicate, onAnnounce, onParticipants }) {
  return (
    <div className="rounded-lg bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 overflow-hidden">
      {/* Cover */}
      <div className="relative h-32 bg-stone-100 dark:bg-stone-700">
        {event.cover_image ? (
          <img
            src={event.cover_image}
            alt=""
            className="w-full h-full object-contain"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-400">
            <ImageIcon size={32} />
          </div>
        )}
        {/* Status badge */}
        <div className="absolute top-2 right-2">
          {event.published ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-900 text-white text-[11px] font-bold">
              Publié
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-dore text-emerald-950 text-[11px] font-bold">
              Brouillon
            </span>
          )}
        </div>
      </div>

      {/* Infos */}
      <div className="p-4">
        <div className="flex items-center gap-2 text-xs text-stone-500 mb-1">
          <Calendar size={12} />
          <span className="font-semibold text-red-600 dark:text-red-400">{event.date_label}</span>
          <span className="text-stone-300">·</span>
          <span>{CATEGORY_LABELS[event.category] || event.category}</span>
        </div>
        <h3 className="font-bold text-stone-800 dark:text-stone-100 mb-1 line-clamp-2">
          {event.title}
        </h3>
        {event.location && (
          <div className="flex items-center gap-1 text-xs text-stone-500 mb-3">
            <MapPin size={11} />
            <span className="truncate">{event.location}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-stone-100 dark:border-stone-700">
          <button
            onClick={onEdit}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-colors press"
          >
            <Pencil size={14} />
            Éditer
          </button>
          <button
            onClick={onTogglePublished}
            title={event.published ? 'Masquer du public' : 'Rendre visible au public'}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors press ${
              event.published
                ? 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-700 dark:text-stone-200'
                : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300'
            }`}
          >
            {event.published ? <><EyeOff size={14} /> Masquer</> : <><Eye size={14} /> Publier</>}
          </button>
          <button
            onClick={onDelete}
            title="Supprimer"
            className="inline-flex items-center justify-center p-2 rounded-lg bg-stone-100 text-red-700 hover:bg-stone-200 dark:bg-stone-700 dark:text-red-300 transition-colors press"
          >
            <Trash2 size={16} />
          </button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3 text-sm font-semibold text-emerald-900 dark:text-yellow-400">
          {onParticipants && <button onClick={onParticipants} className="hover:underline underline-offset-4">Participants</button>}
          <button onClick={onDuplicate} className="hover:underline underline-offset-4">Dupliquer</button>
          {onAnnounce && <button onClick={onAnnounce} className="hover:underline underline-offset-4">Annoncer dans la newsletter</button>}
        </div>
      </div>
    </div>
  );
}

/* ===========================================================
 *  EventForm — modal create/edit
 * =========================================================== */
function EventForm({ event, ready, adminEmail, onClose, onSaved, onError }) {
  const isEdit = !!event.id;
  const [form, setForm] = useState(() => ({
    ...EMPTY_EVENT,
    ...event,
    // Normalise la date pour <input type="date">
    event_date: event.event_date ? event.event_date.slice(0, 10) : '',
    gallery: Array.isArray(event.gallery) ? event.gallery : [],
    start_time: event.start_time?.slice(0, 5) || '',
    end_time: event.end_time?.slice(0, 5) || '',
    capacity: event.capacity ?? '',
  }));
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  /* Validation côté client — mirror des CHECKs Postgres */
  const errors = useMemo(() => {
    const e = {};
    if (!form.title?.trim()) e.title = 'Titre requis';
    else if (form.title.length > 200) e.title = 'Max 200 caractères';
    if (!form.description?.trim()) e.description = 'Description requise';
    else if (form.description.length > 5000) e.description = 'Max 5000 caractères';
    if (!form.event_date) e.event_date = 'Date requise';
    if (!form.date_label?.trim()) e.date_label = 'Texte de la date requis';
    if (form.capacity !== '' && !(Number.isInteger(Number(form.capacity)) && Number(form.capacity) > 0))
      e.capacity = 'Nombre entier, 1 ou plus';
    if (!['social', 'culturel', 'academique'].includes(form.category))
      e.category = 'Catégorie invalide';
    return e;
  }, [form]);

  const hasErrors = Object.keys(errors).length > 0;

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  /* Upload cover */
  const handleCoverFile = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadToStorage(file);
      setField('cover_image', url);
    } catch (err) {
      onError?.(`Upload cover : ${err.message}`);
    } finally {
      setUploadingCover(false);
    }
  };

  /* Upload gallery (multi) */
  const handleGalleryFiles = async (files) => {
    if (!files || files.length === 0) return;
    setUploadingGallery(true);
    try {
      const urls = [];
      for (const file of files) {
        const url = await uploadToStorage(file);
        if (url) urls.push(url);
      }
      setField('gallery', [...form.gallery, ...urls]);
    } catch (err) {
      onError?.(`Upload galerie : ${err.message}`);
    } finally {
      setUploadingGallery(false);
    }
  };

  const removeGalleryItem = (idx) => {
    setField('gallery', form.gallery.filter((_, i) => i !== idx));
  };

  /* Submit */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (hasErrors) return;

    setSaving(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      date_label: form.date_label.trim(),
      event_date: form.event_date || null,
      location: form.location?.trim() || null,
      tag: form.tag?.trim() || null,
      category: form.category,
      cover_image: form.cover_image?.trim() || null,
      image_bg: form.image_bg || null,
      gallery: form.gallery || [],
      published: !!form.published,
      ...(ready && {
        start_time: form.start_time || null,
        end_time: (form.start_time && form.end_time) || null,
        registration_open: !!form.registration_open,
        capacity: form.capacity === '' ? null : Number(form.capacity),
      }),
    };

    let error;
    if (isEdit) {
      ({ error } = await supabase.from('events').update(payload).eq('id', event.id));
    } else {
      ({ error } = await supabase
        .from('events')
        .insert({ ...payload, created_by: adminEmail }));
    }

    setSaving(false);
    if (error) {
      onError?.(`Erreur enregistrement : ${error.message}`);
    } else {
      onSaved?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-4 bg-black/60 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-stone-800 rounded-t-lg md:rounded-lg w-full max-w-3xl max-h-[95vh] md:max-h-[90vh] overflow-y-auto shadow-lg relative animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header sticky */}
        <div className="sticky top-0 z-10 bg-white dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700 px-6 py-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-emerald-900 dark:text-yellow-400">
            {isEdit ? 'Éditer l\'événement' : 'Nouvel événement'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <Field label="Titre" error={errors.title} required>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="Ex: Jumelage Nice-Dakhla"
              className="input"
              maxLength={200}
            />
          </Field>

          {/* Une seule date à choisir : le texte affiché en découle */}
          <div className={`grid gap-4 ${ready ? 'sm:grid-cols-[2fr_1fr_1fr]' : ''}`}>
            <Field label="Date" error={errors.event_date} required>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm((f) => ({
                  ...f, event_date: e.target.value, date_label: e.target.value ? longDate(e.target.value) : '',
                }))}
                className="input"
              />
            </Field>
            {ready && (
              <>
                <Field label="Début">
                  <input type="time" value={form.start_time} onChange={(e) => setField('start_time', e.target.value)} className="input" />
                </Field>
                <Field label="Fin">
                  <input type="time" value={form.end_time} disabled={!form.start_time} onChange={(e) => setField('end_time', e.target.value)} className="input" />
                </Field>
              </>
            )}
          </div>
          {form.event_date && (
            <Field label="Texte affiché sur le site" error={errors.date_label} help="Rempli tout seul. À changer seulement si besoin, par exemple « du 3 au 5 mars ».">
              <input type="text" value={form.date_label} onChange={(e) => setField('date_label', e.target.value)} className="input" maxLength={50} />
            </Field>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Lieu">
              <div className="relative">
                <input
                  type="text"
                  value={form.location || ''}
                  onChange={(e) => setField('location', e.target.value)}
                  placeholder="Ex: Mairie de Nice"
                  className="input"
                  maxLength={200}
                />
              </div>
            </Field>
            <Field label="Tag" help='Étiquette affichée sur la carte (ex: "Institutionnel")'>
              <div className="relative">
                <input
                  type="text"
                  value={form.tag || ''}
                  onChange={(e) => setField('tag', e.target.value)}
                  placeholder="Partenariat, Social…"
                  className="input"
                  maxLength={50}
                />
              </div>
            </Field>
          </div>

          {/* Category */}
          <Field label="Catégorie" error={errors.category} required>
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setField('category', value)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-all press ${
                    form.category === value
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:border-emerald-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </Field>

          {/* Description */}
          <Field
            label="Description"
            error={errors.description}
            required
            help={`${form.description.length} / 5000 caractères — les sauts de ligne sont conservés`}
          >
            <textarea
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={8}
              placeholder="Raconte l'événement en détails…"
              className="input font-sans"
              maxLength={5000}
            />
          </Field>

          {/* Cover image */}
          <Field label="Image de couverture" help="Max 5 MB — JPG, PNG, WebP ou GIF">
            {form.cover_image ? (
              <div className="relative rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700">
                <div className={`h-40 ${IMAGE_BG_OPTIONS.find((o) => o.value === form.image_bg)?.className || 'bg-stone-100'}`}>
                  <img src={form.cover_image} alt="cover" className="w-full h-full object-contain" />
                </div>
                <button
                  type="button"
                  onClick={() => setField('cover_image', '')}
                  className="absolute top-2 right-2 p-2 rounded-full bg-red-600 text-white hover:bg-red-700"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="w-full h-40 rounded-lg border border-dashed border-stone-300 dark:border-stone-600 flex flex-col items-center justify-center text-stone-500 hover:border-emerald-400 hover:text-emerald-700 transition-colors press"
              >
                {uploadingCover ? (
                  <>
                    <Loader2 size={24} className="animate-spin mb-1" />
                    <span className="text-sm">Upload…</span>
                  </>
                ) : (
                  <>
                    <Upload size={24} className="mb-1" />
                    <span className="text-sm font-semibold">Choisir une image</span>
                  </>
                )}
              </button>
            )}
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => handleCoverFile(e.target.files?.[0])}
            />
          </Field>

          {/* Image background (si cover est un logo transparent) */}
          <Field label="Fond de la card" help="Utile si ton image est un logo avec transparence">
            <div className="flex flex-wrap gap-2">
              {IMAGE_BG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setField('image_bg', opt.value)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all press ${
                    form.image_bg === opt.value
                      ? 'border-emerald-700 ring-2 ring-emerald-200'
                      : 'border-stone-200 dark:border-stone-700 hover:border-stone-300'
                  }`}
                >
                  <span className={`w-5 h-5 rounded border border-stone-300 ${opt.className}`} />
                  <span className="text-sm">{opt.label}</span>
                </button>
              ))}
            </div>
          </Field>

          {/* Gallery */}
          <Field label="Galerie (optionnelle)" help="Photos additionnelles affichées dans la modal de détail">
            <div className="space-y-3">
              {form.gallery.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {form.gallery.map((url, i) => (
                    <div key={i} className="relative group aspect-square rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-700">
                      <img src={url} alt={`galerie ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeGalleryItem(i)}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                      >
                        <Trash2 size={18} className="text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={uploadingGallery}
                className="w-full py-3 rounded-lg border border-dashed border-stone-300 dark:border-stone-600 text-stone-500 hover:border-emerald-400 hover:text-emerald-700 transition-colors press inline-flex items-center justify-center gap-2"
              >
                {uploadingGallery ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Upload des photos…
                  </>
                ) : (
                  <>
                    <Upload size={18} />
                    Ajouter des photos
                  </>
                )}
              </button>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => handleGalleryFiles(Array.from(e.target.files || []))}
              />
            </div>
          </Field>

          {ready && (
            <Field label="Inscriptions" error={errors.capacity} help={form.registration_open ? 'Laisse le nombre vide pour ne pas limiter les places.' : undefined}>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-3 cursor-pointer text-sm font-semibold text-stone-700 dark:text-stone-200">
                  <input type="checkbox" checked={form.registration_open} onChange={(e) => setField('registration_open', e.target.checked)} className="h-5 w-5 rounded accent-emerald-700" />
                  Afficher le bouton « Je participe »
                </label>
                {form.registration_open && (
                  <input type="number" min="1" step="1" value={form.capacity} onChange={(e) => setField('capacity', e.target.value)} placeholder="Nombre de places" aria-label="Nombre de places" className="input !w-44" />
                )}
              </div>
            </Field>
          )}

          {/* Published toggle */}
          <Field label="Visibilité">
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setField('published', e.target.checked)}
                className="h-5 w-5 rounded accent-emerald-700"
              />
              <span className="font-semibold">
                {form.published ? (
                  <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <Eye size={16} /> Publié — visible sur le site
                  </span>
                ) : (
                  <span className="text-yellow-700 dark:text-yellow-400 inline-flex items-center gap-1">
                    <EyeOff size={16} /> Brouillon — invisible pour le public
                  </span>
                )}
              </span>
            </label>
          </Field>

          {/* Footer actions */}
          <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-white dark:bg-stone-800 border-t border-stone-200 dark:border-stone-700 flex items-center justify-between gap-3">
            {hasErrors ? (
              <div className="text-sm text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                <AlertCircle size={14} />
                Corrige les erreurs avant d'enregistrer
              </div>
            ) : (
              <div className="text-sm text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                <CheckCircle2 size={14} />
                Tout est prêt
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 font-semibold hover:bg-stone-200 transition-colors press"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={hasErrors || saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 hover:bg-emerald-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-semibold transition-all press"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {isEdit ? 'Enregistrer' : 'Créer'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Styles locaux pour les inputs — évite de répéter les classes Tailwind */}
      <style>{`
        .input {
          display: block;
          width: 100%;
          padding: 0.625rem 0.875rem;
          border-radius: 0.5rem;
          border: 1px solid rgb(214 211 209);
          background: white;
          color: rgb(28 25 23);
          font-size: 0.9375rem;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .dark .input {
          background: rgb(41 37 36);
          border-color: rgb(68 64 60);
          color: rgb(245 245 244);
        }
        .input:focus {
          outline: none;
          border-color: rgb(4 120 87);
          box-shadow: 0 0 0 3px rgba(4, 120, 87, 0.15);
        }
      `}</style>
    </div>
  );
}

/* ===========================================================
 *  Field — wrapper label + error + help
 * =========================================================== */
function Field({ label, error, required, help, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400 inline-flex items-center gap-1">
          <AlertCircle size={12} /> {error}
        </p>
      )}
      {help && !error && (
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{help}</p>
      )}
    </div>
  );
}

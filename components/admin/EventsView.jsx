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
  Tag,
  Save,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '../../src/lib/supabase';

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

export default function EventsView({ adminEmail, pushToast }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | {} | event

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
          <MiniStat label="Publiés" value={stats.published} tone="emerald" />
          <MiniStat label="Brouillons" value={stats.drafts} tone="yellow" />
        </div>
        <button
          onClick={() => setEditing({ ...EMPTY_EVENT })}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-sm transition-all press whitespace-nowrap"
        >
          <Plus size={18} />
          Nouvel événement
        </button>
      </div>

      {/* Liste */}
      {events.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-700">
          <Calendar size={40} className="mx-auto text-stone-400 mb-3" />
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
            />
          ))}
        </div>
      )}

      {/* Modal édition / création */}
      {editing && (
        <EventForm
          event={editing}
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
function MiniStat({ label, value, tone = 'stone' }) {
  const tones = {
    stone: 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200',
    emerald: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300',
    yellow: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
  };
  return (
    <div className={`rounded-lg px-4 py-3 ${tones[tone]}`}>
      <div className="text-xs font-semibold uppercase tracking-wide opacity-75">{label}</div>
      <div className="text-2xl font-bold leading-tight">{value}</div>
    </div>
  );
}

/* ===========================================================
 *  AdminEventCard — carte compacte avec actions
 * =========================================================== */
function AdminEventCard({ event, onEdit, onTogglePublished, onDelete }) {
  return (
    <div className="rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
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
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wide shadow">
              <Eye size={10} /> Publié
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-500 text-white text-[10px] font-bold uppercase tracking-wide shadow">
              <EyeOff size={10} /> Brouillon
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
          <span className="uppercase tracking-wide">{CATEGORY_LABELS[event.category] || event.category}</span>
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
                ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300'
                : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300'
            }`}
          >
            {event.published ? <><EyeOff size={14} /> Masquer</> : <><Eye size={14} /> Publier</>}
          </button>
          <button
            onClick={onDelete}
            title="Supprimer"
            className="inline-flex items-center justify-center p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 transition-colors press"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================================================
 *  EventForm — modal create/edit
 * =========================================================== */
function EventForm({ event, adminEmail, onClose, onSaved, onError }) {
  const isEdit = !!event.id;
  const [form, setForm] = useState(() => ({
    ...EMPTY_EVENT,
    ...event,
    // Normalise la date pour <input type="date">
    event_date: event.event_date ? event.event_date.slice(0, 10) : '',
    gallery: Array.isArray(event.gallery) ? event.gallery : [],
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
    if (!form.date_label?.trim()) e.date_label = 'Date affichée requise (ex: "17 Janvier")';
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
      className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-stone-800 rounded-t-3xl md:rounded-3xl w-full max-w-3xl max-h-[95vh] md:max-h-[90vh] overflow-y-auto shadow-2xl relative animate-scale-in"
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

          {/* Date + location en grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Date affichée" error={errors.date_label} required help='Ex: "17 Janvier" — ce qui apparaîtra sur le site'>
              <input
                type="text"
                value={form.date_label}
                onChange={(e) => setField('date_label', e.target.value)}
                placeholder="17 Janvier"
                className="input"
                maxLength={50}
              />
            </Field>
            <Field label="Date réelle (pour le tri)" help="Optionnel — utilisée pour ordonner les événements">
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setField('event_date', e.target.value)}
                className="input"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Lieu">
              <div className="relative">
                <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={form.location || ''}
                  onChange={(e) => setField('location', e.target.value)}
                  placeholder="Ex: Mairie de Nice"
                  className="input pl-10"
                  maxLength={200}
                />
              </div>
            </Field>
            <Field label="Tag" help='Étiquette affichée sur la carte (ex: "Institutionnel")'>
              <div className="relative">
                <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={form.tag || ''}
                  onChange={(e) => setField('tag', e.target.value)}
                  placeholder="Partenariat, Social…"
                  className="input pl-10"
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
              <div className="relative rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700">
                <div className={`h-40 ${IMAGE_BG_OPTIONS.find((o) => o.value === form.image_bg)?.className || 'bg-stone-100'}`}>
                  <img src={form.cover_image} alt="cover" className="w-full h-full object-contain" />
                </div>
                <button
                  type="button"
                  onClick={() => setField('cover_image', '')}
                  className="absolute top-2 right-2 p-2 rounded-full bg-red-600 text-white shadow hover:bg-red-700"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="w-full h-40 rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-600 flex flex-col items-center justify-center text-stone-500 hover:border-emerald-400 hover:text-emerald-700 transition-colors press"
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
                className="w-full py-3 rounded-lg border-2 border-dashed border-stone-300 dark:border-stone-600 text-stone-500 hover:border-emerald-400 hover:text-emerald-700 transition-colors press inline-flex items-center justify-center gap-2"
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-semibold shadow-sm transition-all press"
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

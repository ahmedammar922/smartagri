import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LuPlus,
  LuSearch,
  LuMapPin,
  LuSprout,
  LuPencil,
  LuTrash2,
  LuArrowRight,
  LuMap,
  LuX,
  LuLocateFixed,
  LuClock,
} from 'react-icons/lu';
import {
  parcelleService,
  notifySaved,
  errorMessage,
  fieldErrors,
  isTemporaryId,
} from '../services/api';
import { DATA_CHANGED } from '../services/offlineSync';
import { TYPES_SOL } from '../constants/agri';
import { validateParcelle, firstError, MAX_DECIMAL } from '../utils/validation';
import { formatNombre } from '../utils/format';
import {
  toLatLng,
  formatCoord,
  parcellesGeolocalisees,
  positionActuelle,
  messageGeolocalisation,
} from '../utils/geo';
import FieldError from '../components/FieldError';
import PageLoader from '../components/PageLoader';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  nom: '',
  surface_ha: '',
  latitude: '',
  longitude: '',
  type_sol: '',
  description: '',
};

const inputClass = (error) =>
  `w-full px-3.5 py-2.5 rounded-lg border ${
    error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300 focus:border-[#166534] focus:ring-[#166534]/15'
  } focus:ring-2 outline-none text-sm`;

const normalize = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export default function Parcelles() {
  const [parcelles, setParcelles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [search, setSearch] = useState('');
  const [filterSol, setFilterSol] = useState('');
  const [filterCultures, setFilterCultures] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [searchParams, setSearchParams] = useSearchParams();
  // Carte de choix de l'emplacement : Leaflet est chargé au premier clic sur « Choisir sur la carte ».
  const [MapPicker, setMapPicker] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [loadingMap, setLoadingMap] = useState(false);
  const mapButtonRef = useRef(null);

  const loadParcelles = useCallback(async () => {
    try {
      const res = await parcelleService.getAll();
      setParcelles(res.data);
    } catch (error) {
      toast.error(errorMessage(error, 'Erreur lors du chargement des parcelles'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParcelles();
    window.addEventListener(DATA_CHANGED, loadParcelles);
    return () => window.removeEventListener(DATA_CHANGED, loadParcelles);
  }, [loadParcelles]);

  const openCreate = useCallback(() => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setEditingId(null);
    setShowForm(true);
  }, []);

  // Bouton « Nouvelle Parcelle » de l'en-tête ou du tableau de bord : /parcelles?nouvelle=1
  useEffect(() => {
    if (searchParams.get('nouvelle')) {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreate]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setEditingId(null);
    setShowForm(false);
    setShowMap(false);
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (formErrors[field]) setFormErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateParcelle(form);
    setFormErrors(errors);
    if (firstError(errors)) {
      toast.error(firstError(errors));
      return;
    }
    setSaving(true);
    try {
      const res = editingId
        ? await parcelleService.update(editingId, form)
        : await parcelleService.create(form);
      notifySaved(res, editingId ? 'Parcelle mise à jour !' : 'Parcelle créée !');
      resetForm();
      loadParcelles();
    } catch (error) {
      setFormErrors(fieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const setCoordinates = ({ lat, lng }) => {
    setForm((current) => ({ ...current, latitude: formatCoord(lat), longitude: formatCoord(lng) }));
    setFormErrors((current) => ({ ...current, latitude: undefined, longitude: undefined }));
  };

  const fillMyPosition = async () => {
    setLocating(true);
    try {
      setCoordinates(await positionActuelle());
      toast.success('Position GPS renseignée.');
    } catch (error) {
      toast.error(messageGeolocalisation(error));
    } finally {
      setLocating(false);
    }
  };

  const openMap = async () => {
    if (!MapPicker) {
      setLoadingMap(true);
      try {
        const module = await import('../components/MapPicker');
        setMapPicker(() => module.default);
      } catch {
        toast.error('Impossible de charger la carte : saisissez les coordonnées ou utilisez votre position.');
        return;
      } finally {
        setLoadingMap(false);
      }
    }
    setShowMap(true);
  };

  const closeMap = () => {
    setShowMap(false);
    requestAnimationFrame(() => mapButtonRef.current?.focus());
  };

  const applyMapPoint = (point) => {
    setCoordinates(point);
    toast.success('Emplacement choisi sur la carte.');
    closeMap();
  };

  const handleEdit = (p) => {
    setForm({
      nom: p.nom,
      surface_ha: p.surface_ha,
      latitude: p.latitude ?? '',
      longitude: p.longitude ?? '',
      type_sol: p.type_sol || '',
      description: p.description || '',
    });
    setFormErrors({});
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette parcelle et toutes ses données ?')) return;
    try {
      const res = await parcelleService.delete(id);
      notifySaved(res, 'Parcelle supprimée');
      loadParcelles();
    } catch (error) {
      toast.error(errorMessage(error, 'Erreur de suppression'));
    }
  };

  const query = normalize(search.trim());
  const filtered = parcelles.filter((p) => {
    const matchSearch =
      !query ||
      [p.nom, p.description, p.cultures_en_cours, p.type_sol].some((value) => normalize(value).includes(query));
    const matchSol = !filterSol || p.type_sol === filterSol;
    const actives = Number(p.nb_cultures_actives || 0);
    const matchCultures =
      !filterCultures || (filterCultures === 'avec' ? actives > 0 : actives === 0);
    return matchSearch && matchSol && matchCultures;
  });

  const totalSurface = parcelles.reduce((acc, p) => acc + parseFloat(p.surface_ha || 0), 0);
  const filtersActive = Boolean(query || filterSol || filterCultures);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Mes Parcelles
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {parcelles.length} parcelle{parcelles.length > 1 ? 's' : ''} •{' '}
            {formatNombre(totalSurface)} ha au total
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white text-sm font-semibold rounded-lg shadow-xs transition-all w-fit"
        >
          <LuPlus className="w-4 h-4" />
          <span>Nouvelle Parcelle</span>
        </button>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex flex-col md:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <LuSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Rechercher par nom, culture, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher une parcelle"
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-[#F7F8F5]/60 focus:bg-white focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm transition-all"
          />
        </div>
        <select
          value={filterSol}
          onChange={(e) => setFilterSol(e.target.value)}
          aria-label="Filtrer par type de sol"
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-[#166534] outline-none text-sm text-slate-700 font-medium"
        >
          <option value="">Tous les types de sol</option>
          {TYPES_SOL.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={filterCultures}
          onChange={(e) => setFilterCultures(e.target.value)}
          aria-label="Filtrer par cultures"
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-[#166534] outline-none text-sm text-slate-700 font-medium"
        >
          <option value="">Toutes les parcelles</option>
          <option value="avec">Avec culture en cours</option>
          <option value="sans">Sans culture en cours</option>
        </select>
      </div>
      {filtersActive && (
        <p className="text-xs text-slate-500 -mt-3">
          {filtered.length} résultat{filtered.length > 1 ? 's' : ''} sur {parcelles.length}
        </p>
      )}

      {/* Form Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
          onClick={() => resetForm()}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="parcelle-form-title"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 id="parcelle-form-title" className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Modifier la parcelle' : 'Nouvelle parcelle'}
              </h2>
              <button
                type="button"
                onClick={resetForm}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fermer"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="parcelle-nom" className="block text-sm font-medium text-slate-700 mb-1">
                  Nom *
                </label>
                <input
                  id="parcelle-nom"
                  type="text"
                  value={form.nom}
                  onChange={(e) => updateField('nom', e.target.value)}
                  required
                  maxLength={100}
                  placeholder="Ex: Oliveraie Nord"
                  className={inputClass(formErrors.nom)}
                />
                <FieldError message={formErrors.nom} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="parcelle-surface" className="block text-sm font-medium text-slate-700 mb-1">
                    Surface (ha) *
                  </label>
                  <input
                    id="parcelle-surface"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={MAX_DECIMAL}
                    value={form.surface_ha}
                    onChange={(e) => updateField('surface_ha', e.target.value)}
                    required
                    placeholder="3.5"
                    className={inputClass(formErrors.surface_ha)}
                  />
                  <FieldError message={formErrors.surface_ha} />
                </div>
                <div>
                  <label htmlFor="parcelle-sol" className="block text-sm font-medium text-slate-700 mb-1">
                    Type de sol
                  </label>
                  <select
                    id="parcelle-sol"
                    value={form.type_sol}
                    onChange={(e) => updateField('type_sol', e.target.value)}
                    className={`${inputClass(formErrors.type_sol)} bg-white`}
                  >
                    <option value="">Sélectionner</option>
                    {TYPES_SOL.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <FieldError message={formErrors.type_sol} />
                </div>
              </div>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-1">
                  <span className="text-sm font-medium text-slate-700">Coordonnées GPS</span>
                  <div className="flex items-center gap-4">
                    <button
                      ref={mapButtonRef}
                      type="button"
                      onClick={openMap}
                      disabled={loadingMap}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline disabled:opacity-50"
                    >
                      <LuMap className="w-3.5 h-3.5" />
                      {loadingMap ? 'Chargement de la carte…' : 'Choisir sur la carte'}
                    </button>
                    <button
                      type="button"
                      onClick={fillMyPosition}
                      disabled={locating}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline disabled:opacity-50"
                    >
                      <LuLocateFixed className="w-3.5 h-3.5" />
                      {locating ? 'Localisation…' : 'Utiliser ma position'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="parcelle-lat" className="sr-only">Latitude</label>
                    <input
                      id="parcelle-lat"
                      type="number"
                      step="any"
                      min="-90"
                      max="90"
                      value={form.latitude}
                      onChange={(e) => updateField('latitude', e.target.value)}
                      placeholder="Latitude (ex. 34.7406)"
                      className={inputClass(formErrors.latitude)}
                    />
                    <FieldError message={formErrors.latitude} />
                  </div>
                  <div>
                    <label htmlFor="parcelle-lon" className="sr-only">Longitude</label>
                    <input
                      id="parcelle-lon"
                      type="number"
                      step="any"
                      min="-180"
                      max="180"
                      value={form.longitude}
                      onChange={(e) => updateField('longitude', e.target.value)}
                      placeholder="Longitude (ex. 10.7600)"
                      className={inputClass(formErrors.longitude)}
                    />
                    <FieldError message={formErrors.longitude} />
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Nécessaires pour la météo et les alertes de gel, canicule et pluie.
                </p>
              </div>
              <div>
                <label htmlFor="parcelle-description" className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="parcelle-description"
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  rows={2}
                  maxLength={1000}
                  placeholder="Notes sur la parcelle..."
                  className={`${inputClass(formErrors.description)} resize-none`}
                />
                <FieldError message={formErrors.description} />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-[#166534] hover:bg-[#15803D] disabled:opacity-60 text-white font-semibold rounded-lg transition-all text-sm"
                >
                  {saving ? 'Enregistrement…' : editingId ? 'Enregistrer' : 'Créer la parcelle'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-all text-sm"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Choix de l'emplacement sur la carte (au-dessus du formulaire) */}
      {showForm && showMap && MapPicker && (
        <MapPicker
          initial={toLatLng(form.latitude, form.longitude)}
          autres={parcellesGeolocalisees(parcelles, editingId)}
          onConfirm={applyMapPoint}
          onClose={closeMap}
        />
      )}

      {/* Parcelles Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 text-center py-16 px-4">
          <div className="w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center mx-auto mb-4">
            <LuMap className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
            {parcelles.length === 0 ? 'Aucune parcelle enregistrée' : 'Aucun résultat'}
          </h3>
          <p className="text-slate-500 text-sm">
            {parcelles.length === 0
              ? 'Commencez par créer votre première parcelle agricole.'
              : 'Essayez de modifier votre recherche ou vos filtres.'}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const rentabilite =
              parseFloat(p.total_revenus || 0) - parseFloat(p.total_depenses || 0);
            const temporary = isTemporaryId(p.id);
            const actives = Number(p.nb_cultures_actives || 0);
            const header = (
              <>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-slate-900 truncate">
                      {p.nom}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="text-xs font-semibold text-slate-700 tabular-nums">
                        {formatNombre(p.surface_ha)} ha
                      </span>
                      {p.type_sol && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F7F8F5] border border-slate-200 text-slate-600 text-[11px] font-medium">
                          {p.type_sol}
                        </span>
                      )}
                      {p._pending && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold">
                          <LuClock className="w-3 h-3" /> En attente de synchronisation
                        </span>
                      )}
                    </div>
                  </div>
                  {!temporary && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 tabular-nums ${
                        rentabilite >= 0
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {rentabilite >= 0 ? '+' : ''}
                      {formatNombre(rentabilite)} TND
                    </span>
                  )}
                </div>

                {p.description && (
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">{p.description}</p>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500 gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1 min-w-0" title={p.cultures_en_cours || undefined}>
                      <LuSprout className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                      <span className="truncate">
                        {actives > 0
                          ? `${actives} en cours${p.cultures_en_cours ? ` : ${p.cultures_en_cours}` : ''}`
                          : 'Aucune culture en cours'}
                      </span>
                    </span>
                    {p.latitude != null && p.latitude !== '' && (
                      <span className="inline-flex items-center gap-1 text-slate-500 shrink-0">
                        <LuMapPin className="w-3.5 h-3.5 text-[#166534]" />
                        GPS
                      </span>
                    )}
                  </div>
                  {!temporary && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#166534] shrink-0">
                      Détails <LuArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </>
            );
            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[#166534]/30 transition-all duration-200 flex flex-col justify-between overflow-hidden"
              >
                {temporary ? (
                  <div className="block p-5 flex-1">{header}</div>
                ) : (
                  <Link to={`/parcelles/${p.id}`} className="block p-5 flex-1">
                    {header}
                  </Link>
                )}

                {temporary ? (
                  <p className="border-t border-slate-100 bg-[#FAFAF8] px-4 py-2.5 text-[11px] text-slate-500">
                    Disponible après synchronisation (retour du réseau).
                  </p>
                ) : (
                  <div className="flex border-t border-slate-100 bg-[#FAFAF8]">
                    <button
                      onClick={() => handleEdit(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                    >
                      <LuPencil className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors border-l border-slate-100"
                    >
                      <LuTrash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

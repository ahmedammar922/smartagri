import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  LuArrowLeft,
  LuMapPin,
  LuDroplets,
  LuWind,
  LuWallet,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuX,
  LuRuler,
  LuLayers,
  LuSearch,
  LuClock,
  LuCircleCheck,
  LuCloudSun,
  LuUmbrella,
} from 'react-icons/lu';
import {
  parcelleService,
  cultureService,
  interventionService,
  recolteService,
  depenseService,
  meteoService,
  notifySaved,
  errorMessage,
  fieldErrors,
  isTemporaryId,
} from '../services/api';
import { DATA_CHANGED } from '../services/offlineSync';
import {
  TYPES_INTERVENTION,
  CATEGORIES_DEPENSE,
  QUALITES_RECOLTE,
  STATUTS_CULTURE,
} from '../constants/agri';
import {
  validateCulture,
  validateIntervention,
  validateRecolte,
  validateDepense,
  firstError,
  MAX_DECIMAL,
} from '../utils/validation';
import { formatDate, toInputDate, todayInput, parseDate, formatNombre } from '../utils/format';
import InterventionIcon from '../components/InterventionIcon';
import WeatherAlert from '../components/WeatherAlert';
import WeatherIcon from '../components/WeatherIcon';
import FieldError from '../components/FieldError';
import PageLoader from '../components/PageLoader';
import toast from 'react-hot-toast';

const tabs = ['Cultures', 'Interventions', 'Récoltes', 'Dépenses', 'Rentabilité'];

const SERVICES = {
  Cultures: cultureService,
  Interventions: interventionService,
  Récoltes: recolteService,
  Dépenses: depenseService,
};

const VALIDATORS = {
  Cultures: validateCulture,
  Interventions: validateIntervention,
  Récoltes: validateRecolte,
  Dépenses: validateDepense,
};

const FORM_TITLES = {
  Cultures: ['Nouvelle culture', 'Modifier la culture'],
  Interventions: ['Nouvelle intervention', "Modifier l'intervention"],
  Récoltes: ['Nouvelle récolte', 'Modifier la récolte'],
  Dépenses: ['Nouvelle dépense', 'Modifier la dépense'],
};

const PERIODES = [
  { value: '', label: 'Toutes les dates' },
  { value: '30', label: '30 derniers jours' },
  { value: '90', label: '3 derniers mois' },
  { value: '365', label: '12 derniers mois' },
];

const CULTURE_FILTERS = [
  { value: '', label: 'Toutes' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'termine', label: 'Historique' },
];

const statutLabel = (statut) => STATUTS_CULTURE.find((s) => s.value === statut)?.label || statut;

const normalize = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

// Dose d'une intervention (nombre, diagramme UML du CDC) au format français : 2.5 -> « 2,5 »
const doseText = (dose) => (dose === null || dose === undefined || dose === '' ? '' : formatNombre(dose, 3));

// Description, produit et dose sur une ligne : « Contre la mouche — Cuivre — Dose : 2,5 »
const interventionDetails = (i) =>
  [i.description, i.produit_utilise, doseText(i.dose) && `Dose : ${doseText(i.dose)}`].filter(Boolean).join(' — ');

const inputClass = (error) =>
  `w-full px-3.5 py-2.5 rounded-lg border ${
    error
      ? 'border-red-400 focus:ring-2 focus:ring-red-200'
      : 'border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15'
  } outline-none text-sm`;

const labelClass = 'block text-sm font-medium text-slate-700 mb-1';

function defaultForm(type) {
  const today = todayInput();
  switch (type) {
    case 'Cultures':
      return { nom_culture: '', date_semis: '', date_recolte_prevue: '', statut: 'en_cours', notes: '' };
    case 'Interventions':
      return { type: 'Arrosage', description: '', date: today, produit_utilise: '', dose: '' };
    case 'Récoltes':
      return { quantite_kg: '', date_recolte: today, qualite: 'Bonne', prix_vente_unitaire: '' };
    case 'Dépenses':
      return { categorie: 'Intrants', description: '', montant: '', date: today };
    default:
      return {};
  }
}

function formFromItem(type, item) {
  switch (type) {
    case 'Cultures':
      return {
        nom_culture: item.nom_culture,
        date_semis: toInputDate(item.date_semis),
        date_recolte_prevue: toInputDate(item.date_recolte_prevue),
        statut: item.statut || 'en_cours',
        notes: item.notes || '',
      };
    case 'Interventions':
      return {
        type: item.type,
        description: item.description || '',
        date: toInputDate(item.date),
        produit_utilise: item.produit_utilise || '',
        dose: item.dose ?? '',
      };
    case 'Récoltes':
      return {
        quantite_kg: item.quantite_kg,
        date_recolte: toInputDate(item.date_recolte),
        qualite: item.qualite || 'Bonne',
        prix_vente_unitaire: item.prix_vente_unitaire ?? '',
      };
    case 'Dépenses':
      return {
        categorie: item.categorie,
        description: item.description || '',
        montant: item.montant,
        date: toInputDate(item.date),
      };
    default:
      return {};
  }
}

function meteoErrorMessage(error) {
  if (!error?.response) {
    return navigator.onLine
      ? 'Service météo injoignable pour le moment.'
      : 'Météo indisponible hors ligne : aucune donnée enregistrée pour cette parcelle.';
  }
  if (error.response.status === 400) {
    return 'Ajoutez les coordonnées GPS de la parcelle pour afficher la météo et les alertes.';
  }
  if (error.response.status === 503) {
    return error.response.data?.message || 'Configurez la clé API OpenWeatherMap pour afficher la météo locale.';
  }
  return 'Météo momentanément indisponible.';
}

function PendingBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold whitespace-nowrap"
      title="Saisi hors ligne : sera envoyé au serveur au retour du réseau"
    >
      <LuClock className="w-3 h-3" /> À synchroniser
    </span>
  );
}

function RowActions({ item, onEdit, onDelete, children }) {
  if (isTemporaryId(item.id)) return null;
  return (
    <div className="inline-flex items-center gap-1">
      {children}
      <button
        onClick={onEdit}
        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#166534]"
        title="Modifier"
        aria-label="Modifier"
      >
        <LuPencil className="w-4 h-4" />
      </button>
      <button
        onClick={onDelete}
        className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
        title="Supprimer"
        aria-label="Supprimer"
      >
        <LuTrash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function ParcelleDetail() {
  const { id } = useParams();
  const [parcelle, setParcelle] = useState(null);
  const [activeTab, setActiveTab] = useState('Cultures');
  const [cultures, setCultures] = useState([]);
  const [interventions, setInterventions] = useState([]);
  const [recoltes, setRecoltes] = useState([]);
  const [depenses, setDepenses] = useState([]);
  const [rentabilite, setRentabilite] = useState(null);
  const [meteo, setMeteo] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [meteoError, setMeteoError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [cultureFilter, setCultureFilter] = useState('');
  const [interSearch, setInterSearch] = useState('');
  const [interType, setInterType] = useState('');
  const [interPeriode, setInterPeriode] = useState('');
  const [interSince, setInterSince] = useState(null);

  const loadData = useCallback(async () => {
    const [pRes, cRes, iRes, rRes, dRes, rentRes] = await Promise.allSettled([
      parcelleService.getById(id),
      cultureService.getAll(id),
      interventionService.getAll(id),
      recolteService.getAll(id),
      depenseService.getAll(id),
      parcelleService.getRentabilite(id),
    ]);
    if (pRes.status === 'fulfilled') {
      setParcelle(pRes.value.data);
    } else {
      const status = pRes.reason?.response?.status;
      if (status === 404 || status === 400) setParcelle(null);
      else toast.error(errorMessage(pRes.reason, 'Erreur de chargement'), { id: 'parcelle-load' });
    }
    if (cRes.status === 'fulfilled') setCultures(cRes.value.data);
    if (iRes.status === 'fulfilled') setInterventions(iRes.value.data);
    if (rRes.status === 'fulfilled') setRecoltes(rRes.value.data);
    if (dRes.status === 'fulfilled') setDepenses(dRes.value.data);
    if (rentRes.status === 'fulfilled') setRentabilite(rentRes.value.data);
    setLoading(false);
  }, [id]);

  // Météo, prévisions et alertes de la parcelle (F08) : chargées à part, sans bloquer la page.
  const loadMeteo = useCallback(async () => {
    const [mRes, fRes, aRes] = await Promise.allSettled([
      meteoService.getCurrent(id),
      meteoService.getForecast(id),
      meteoService.getParcelleAlerts(id),
    ]);
    setMeteo(mRes.status === 'fulfilled' ? mRes.value.data : null);
    setForecast(fRes.status === 'fulfilled' ? fRes.value.data.forecasts || [] : []);
    setAlerts(aRes.status === 'fulfilled' ? aRes.value.data.alerts || [] : []);
    setMeteoError(mRes.status === 'rejected' ? meteoErrorMessage(mRes.reason) : null);
  }, [id]);

  useEffect(() => {
    loadData();
    loadMeteo();
  }, [loadData, loadMeteo]);

  // Données synchronisées après une saisie hors ligne.
  useEffect(() => {
    window.addEventListener(DATA_CHANGED, loadData);
    return () => window.removeEventListener(DATA_CHANGED, loadData);
  }, [loadData]);

  const openForm = (type, item = null) => {
    setEditingId(item ? item.id : null);
    setFormData(item ? formFromItem(type, item) : defaultForm(type));
    setFormErrors({});
    setShowForm(type);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormErrors({});
  };

  const updateField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    const errors = VALIDATORS[showForm](formData);
    setFormErrors(errors);
    if (firstError(errors)) {
      toast.error(firstError(errors));
      return;
    }
    setSaving(true);
    try {
      const service = SERVICES[showForm];
      const res = editingId
        ? await service.update(id, editingId, formData)
        : await service.create(id, formData);
      notifySaved(res, editingId ? 'Modifié avec succès !' : 'Ajouté avec succès !');
      closeForm();
      loadData();
    } catch (error) {
      setFormErrors(fieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type, itemId) => {
    if (!window.confirm('Supprimer cet élément ?')) return;
    try {
      const res = await SERVICES[type].delete(id, itemId);
      notifySaved(res, 'Supprimé !');
      loadData();
    } catch (error) {
      toast.error(errorMessage(error, 'Erreur de suppression'));
    }
  };

  // Une culture terminée passe dans l'historique des cultures passées.
  const markCultureDone = async (culture) => {
    try {
      const res = await cultureService.update(id, culture.id, {
        ...formFromItem('Cultures', culture),
        statut: 'termine',
      });
      notifySaved(res, `« ${culture.nom_culture} » est passée dans l'historique.`);
      loadData();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  if (loading) return <PageLoader />;

  if (!parcelle) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 text-center py-16 px-4">
        <p className="text-slate-500 font-medium">Parcelle non trouvée</p>
        <Link
          to="/parcelles"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline mt-3"
        >
          <LuArrowLeft className="w-4 h-4" />
          <span>Retour aux parcelles</span>
        </Link>
      </div>
    );
  }

  // ----- Cultures : en cours d'abord, puis l'historique -----
  const culturesEnCours = cultures.filter((c) => c.statut === 'en_cours');
  const culturesPassees = cultures.filter((c) => c.statut !== 'en_cours');
  const cultureCounts = { '': cultures.length, en_cours: culturesEnCours.length, termine: culturesPassees.length };
  const visibleCultures = (
    cultureFilter === 'en_cours' ? culturesEnCours : cultureFilter === 'termine' ? culturesPassees : cultures
  )
    .slice()
    .sort(
      (a, b) =>
        (a.statut === 'en_cours' ? 0 : 1) - (b.statut === 'en_cours' ? 0 : 1) ||
        String(b.date_semis || '').localeCompare(String(a.date_semis || ''))
    );

  // ----- Interventions : recherche, type et période -----
  const query = normalize(interSearch.trim());
  const visibleInterventions = interventions.filter((i) => {
    if (interType && i.type !== interType) return false;
    if (query && ![i.type, interventionDetails(i), i.dose].some((v) => normalize(v).includes(query))) {
      return false;
    }
    if (interSince) {
      const date = parseDate(i.date);
      if (!date || date.getTime() < interSince) return false;
    }
    return true;
  });
  const typeCounts = interventions.reduce((acc, i) => ({ ...acc, [i.type]: (acc[i.type] || 0) + 1 }), {});
  const interFiltersActive = Boolean(query || interType || interPeriode);

  const hasGps = parcelle.latitude != null && parcelle.longitude != null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/parcelles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#166534] mb-3 transition-colors"
        >
          <LuArrowLeft className="w-3.5 h-3.5" />
          <span>Mes Parcelles</span>
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {parcelle.nom}
        </h1>
        <div className="flex flex-wrap items-center gap-2.5 mt-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 tabular-nums">
            <LuRuler className="w-3.5 h-3.5 text-[#166534]" />
            {formatNombre(parcelle.surface_ha)} ha
          </span>
          {parcelle.type_sol && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
              <LuLayers className="w-3.5 h-3.5 text-[#059669]" />
              Sol {parcelle.type_sol}
            </span>
          )}
          {hasGps && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600 tabular-nums">
              <LuMapPin className="w-3.5 h-3.5 text-[#166534]" />
              {parseFloat(parcelle.latitude).toFixed(4)}, {parseFloat(parcelle.longitude).toFixed(4)}
            </span>
          )}
          {parcelle._pending && <PendingBadge />}
        </div>
        {parcelle.description && <p className="text-sm text-slate-500 mt-3 max-w-3xl">{parcelle.description}</p>}
      </div>

      {/* Alertes météo de la parcelle (gel, canicule, pluie) */}
      {alerts.length > 0 && (
        <section className="space-y-2.5" aria-label="Alertes météo de la parcelle">
          {alerts.map((alert) => (
            <WeatherAlert key={`${alert.type}-${alert.date_prevue}`} alert={alert} />
          ))}
        </section>
      )}

      {/* Météo + Rentabilité Summary */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Météo widget */}
        <div className="bg-gradient-to-br from-[#0F4C81] to-[#1D4ED8] rounded-2xl p-6 text-white shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-100">
              <LuCloudSun className="w-4 h-4" />
              Météo actuelle
            </span>
            {meteo && alerts.length === 0 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-sky-50">
                Aucune alerte sur 3 jours
              </span>
            )}
          </div>
          {meteo ? (
            <div className="flex items-center gap-5">
              <WeatherIcon code={meteo.icon} className="w-12 h-12 text-sky-100 shrink-0" />
              <div className="font-display text-4xl font-bold tabular-nums">
                {Math.round(meteo.temperature)}°C
              </div>
              <div className="text-sm text-sky-100 space-y-1">
                <p className="capitalize font-medium text-white">{meteo.description}</p>
                <div className="flex items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1">
                    <LuDroplets className="w-3.5 h-3.5" /> {meteo.humidity}%
                  </span>
                  {meteo.wind_speed != null && (
                    <span className="inline-flex items-center gap-1">
                      <LuWind className="w-3.5 h-3.5" /> {meteo.wind_speed} m/s
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-sky-100/90">
              {meteoError || (hasGps ? 'Chargement de la météo…' : 'Ajoutez les coordonnées GPS de la parcelle pour afficher la météo.')}
            </p>
          )}
          {forecast.length > 0 && (
            <div className="flex gap-2.5 mt-5 overflow-x-auto pb-1">
              {forecast.slice(0, 5).map((f) => {
                const pluie = Math.round((f.pop || 0) * 100);
                return (
                  <div
                    key={f.date}
                    className="text-center bg-white/10 backdrop-blur-xs rounded-xl px-3 py-2 min-w-[72px]"
                    title={f.description}
                  >
                    <div className="text-[11px] text-sky-100 capitalize">
                      {formatDate(f.date, { weekday: 'short', day: 'numeric' })}
                    </div>
                    <WeatherIcon code={f.icon} className="w-5 h-5 mx-auto mt-1 text-sky-50" />
                    <div className="text-sm font-bold mt-1 tabular-nums">{Math.round(f.temp_max)}°</div>
                    <div className="text-xs text-sky-200 tabular-nums">{Math.round(f.temp_min)}°</div>
                    <div
                      className={`text-[11px] mt-1 inline-flex items-center gap-0.5 tabular-nums ${
                        pluie >= 60 ? 'text-white font-semibold' : 'text-sky-200'
                      }`}
                      title="Probabilité de pluie"
                    >
                      <LuUmbrella className="w-3 h-3" /> {pluie}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rentabilité summary */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Rentabilité de la parcelle
            </span>
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <LuWallet className="w-4 h-4" />
            </div>
          </div>
          {rentabilite ? (
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Revenus</span>
                <span className="font-semibold text-[#15803D] tabular-nums">
                  +{formatNombre(rentabilite.total_revenus)} TND
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Dépenses</span>
                <span className="font-semibold text-red-600 tabular-nums">
                  -{formatNombre(rentabilite.total_depenses)} TND
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline">
                <span className="text-sm font-semibold text-slate-900">Marge nette</span>
                <span
                  className={`font-display text-xl font-bold tabular-nums ${
                    rentabilite.marge_nette >= 0 ? 'text-[#065F46]' : 'text-red-600'
                  }`}
                >
                  {rentabilite.marge_nette >= 0 ? '+' : ''}
                  {formatNombre(rentabilite.marge_nette)} TND
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Aucune donnée financière</p>
          )}
        </div>
      </div>

      {/* Segmented Tabs */}
      <div
        className="inline-flex gap-1 bg-white border border-slate-200/80 rounded-xl p-1 overflow-x-auto max-w-full shadow-xs"
        role="tablist"
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all ${
              activeTab === tab
                ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        {activeTab !== 'Rentabilité' && (
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-display text-lg font-bold text-slate-900">{activeTab}</h3>
            <button
              onClick={() => openForm(activeTab)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#166534] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-all"
            >
              <LuPlus className="w-4 h-4" />
              <span>Ajouter</span>
            </button>
          </div>
        )}

        {/* Cultures Tab : cultures en cours et historique des cultures passées */}
        {activeTab === 'Cultures' && (
          <>
            {cultures.length > 0 && (
              <div className="inline-flex gap-1 bg-[#F7F8F5] border border-slate-200 rounded-lg p-1 mb-4">
                {CULTURE_FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setCultureFilter(f.value)}
                    aria-pressed={cultureFilter === f.value}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                      cultureFilter === f.value ? 'bg-white text-[#166534] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {f.label} <span className="tabular-nums text-slate-400">({cultureCounts[f.value]})</span>
                  </button>
                ))}
              </div>
            )}
            {visibleCultures.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                      <th className="text-left py-3 px-2 font-semibold">Culture</th>
                      <th className="text-left py-3 px-2 font-semibold">Semis</th>
                      <th className="text-left py-3 px-2 font-semibold">Récolte prévue</th>
                      <th className="text-left py-3 px-2 font-semibold">Statut</th>
                      <th className="text-right py-3 px-2 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCultures.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                        <td className="py-3 px-2">
                          <div className="font-semibold text-slate-900">{c.nom_culture}</div>
                          {c.notes && <div className="text-xs text-slate-500 line-clamp-1">{c.notes}</div>}
                        </td>
                        <td className="py-3 px-2 text-slate-600 tabular-nums">{formatDate(c.date_semis)}</td>
                        <td className="py-3 px-2 text-slate-600 tabular-nums">{formatDate(c.date_recolte_prevue)}</td>
                        <td className="py-3 px-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                c.statut === 'en_cours'
                                  ? 'bg-[#ECFDF5] text-[#065F46]'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {statutLabel(c.statut)}
                            </span>
                            {c._pending && <PendingBadge />}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <RowActions
                            item={c}
                            onEdit={() => openForm('Cultures', c)}
                            onDelete={() => handleDelete('Cultures', c.id)}
                          >
                            {c.statut === 'en_cours' && (
                              <button
                                onClick={() => markCultureDone(c)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECFDF5] hover:text-[#166534]"
                                title="Marquer comme terminée (historique)"
                                aria-label="Marquer comme terminée"
                              >
                                <LuCircleCheck className="w-4 h-4" />
                              </button>
                            )}
                          </RowActions>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-slate-400 text-sm text-center py-8">
                {cultures.length === 0
                  ? 'Aucune culture enregistrée'
                  : cultureFilter === 'termine'
                  ? 'Aucune culture passée pour le moment'
                  : 'Aucune culture en cours'}
              </p>
            )}
          </>
        )}

        {/* Interventions Tab : recherche et filtres */}
        {activeTab === 'Interventions' && (
          <>
            {interventions.length > 0 && (
              <div className="space-y-3 mb-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <LuSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={interSearch}
                      onChange={(e) => setInterSearch(e.target.value)}
                      placeholder="Rechercher (description, produit, dose)..."
                      aria-label="Rechercher une intervention"
                      className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-[#F7F8F5]/60 focus:bg-white focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm"
                    />
                  </div>
                  <select
                    value={interPeriode}
                    onChange={(e) => {
                      const jours = e.target.value;
                      setInterPeriode(jours);
                      setInterSince(jours ? Date.now() - Number(jours) * 24 * 60 * 60 * 1000 : null);
                    }}
                    aria-label="Filtrer par période"
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-[#166534] outline-none text-sm text-slate-700 font-medium"
                  >
                    {PERIODES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par type">
                  <button
                    type="button"
                    onClick={() => setInterType('')}
                    aria-pressed={!interType}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${
                      !interType
                        ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Tous ({interventions.length})
                  </button>
                  {TYPES_INTERVENTION.filter((t) => typeCounts[t]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setInterType(interType === t ? '' : t)}
                      aria-pressed={interType === t}
                      className={`inline-flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full border text-xs font-semibold ${
                        interType === t
                          ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <InterventionIcon type={t} size="xs" />
                      {t} ({typeCounts[t]})
                    </button>
                  ))}
                </div>
              </div>
            )}
            {visibleInterventions.length > 0 ? (
              <div className="space-y-2.5">
                {interFiltersActive && (
                  <p className="text-xs text-slate-500">
                    {visibleInterventions.length} intervention{visibleInterventions.length > 1 ? 's' : ''} sur{' '}
                    {interventions.length}
                  </p>
                )}
                {visibleInterventions.map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F7F8F5] hover:bg-slate-100/80 transition-colors"
                  >
                    <InterventionIcon type={i.type} />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{i.type}</p>
                        {i._pending && <PendingBadge />}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {interventionDetails(i) || 'Sans description'}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium tabular-nums whitespace-nowrap">
                      {formatDate(i.date)}
                    </span>
                    <RowActions
                      item={i}
                      onEdit={() => openForm('Interventions', i)}
                      onDelete={() => handleDelete('Interventions', i.id)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-sm text-center py-8">
                {interventions.length === 0
                  ? 'Aucune intervention enregistrée'
                  : 'Aucune intervention ne correspond à ces critères'}
              </p>
            )}
          </>
        )}

        {/* Récoltes Tab */}
        {activeTab === 'Récoltes' &&
          (recoltes.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left py-3 px-2 font-semibold">Date</th>
                    <th className="text-left py-3 px-2 font-semibold">Quantité</th>
                    <th className="text-left py-3 px-2 font-semibold">Qualité</th>
                    <th className="text-left py-3 px-2 font-semibold">Prix unitaire</th>
                    <th className="text-left py-3 px-2 font-semibold">Total</th>
                    <th className="text-right py-3 px-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recoltes.map((r) => {
                    const hasPrice = r.prix_vente_unitaire !== null && r.prix_vente_unitaire !== undefined && r.prix_vente_unitaire !== '';
                    return (
                      <tr key={r.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                        <td className="py-3 px-2 text-slate-600 tabular-nums">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {formatDate(r.date_recolte)}
                            {r._pending && <PendingBadge />}
                          </div>
                        </td>
                        <td className="py-3 px-2 font-semibold text-slate-900 tabular-nums">
                          {formatNombre(r.quantite_kg)} kg
                        </td>
                        <td className="py-3 px-2 text-slate-600">{r.qualite || '-'}</td>
                        <td className="py-3 px-2 text-slate-600 tabular-nums">
                          {hasPrice ? `${formatNombre(r.prix_vente_unitaire)} TND/kg` : '-'}
                        </td>
                        <td className="py-3 px-2 font-semibold text-[#15803D] tabular-nums">
                          {hasPrice ? `${formatNombre(r.quantite_kg * r.prix_vente_unitaire)} TND` : '-'}
                        </td>
                        <td className="py-3 px-2 text-right">
                          <RowActions
                            item={r}
                            onEdit={() => openForm('Récoltes', r)}
                            onDelete={() => handleDelete('Récoltes', r.id)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune récolte enregistrée</p>
          ))}

        {/* Dépenses Tab */}
        {activeTab === 'Dépenses' &&
          (depenses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left py-3 px-2 font-semibold">Date</th>
                    <th className="text-left py-3 px-2 font-semibold">Catégorie</th>
                    <th className="text-left py-3 px-2 font-semibold">Description</th>
                    <th className="text-left py-3 px-2 font-semibold">Montant</th>
                    <th className="text-right py-3 px-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {depenses.map((d) => (
                    <tr key={d.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                      <td className="py-3 px-2 text-slate-600 tabular-nums">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {formatDate(d.date)}
                          {d._pending && <PendingBadge />}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold">
                          {d.categorie}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-slate-600">{d.description || '-'}</td>
                      <td className="py-3 px-2 font-semibold text-red-600 tabular-nums">
                        -{formatNombre(d.montant)} TND
                      </td>
                      <td className="py-3 px-2 text-right">
                        <RowActions
                          item={d}
                          onEdit={() => openForm('Dépenses', d)}
                          onDelete={() => handleDelete('Dépenses', d.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune dépense enregistrée</p>
          ))}

        {/* Rentabilité Tab */}
        {activeTab === 'Rentabilité' &&
          (rentabilite ? (
            <div className="space-y-5">
              <h3 className="font-display text-lg font-bold text-slate-900">Analyse de Rentabilité</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-5 text-center">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#065F46] mb-1">
                    Total Revenus
                  </div>
                  <div className="font-display text-2xl font-bold text-[#15803D] tabular-nums">
                    {formatNombre(rentabilite.total_revenus)} TND
                  </div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center">
                  <div className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1">
                    Total Dépenses
                  </div>
                  <div className="font-display text-2xl font-bold text-red-700 tabular-nums">
                    {formatNombre(rentabilite.total_depenses)} TND
                  </div>
                </div>
                <div
                  className={`rounded-xl p-5 text-center border ${
                    rentabilite.marge_nette >= 0
                      ? 'bg-[#DCFCE7] border-[#86EFAC]'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold uppercase tracking-wider mb-1 ${
                      rentabilite.marge_nette >= 0 ? 'text-[#166534]' : 'text-red-700'
                    }`}
                  >
                    Marge Nette
                  </div>
                  <div
                    className={`font-display text-2xl font-bold tabular-nums ${
                      rentabilite.marge_nette >= 0 ? 'text-[#166534]' : 'text-red-700'
                    }`}
                  >
                    {rentabilite.marge_nette >= 0 ? '+' : ''}
                    {formatNombre(rentabilite.marge_nette)} TND
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Marge nette = revenus des récoltes (quantité × prix unitaire) − dépenses de la parcelle.
              </p>
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune donnée financière disponible</p>
          ))}
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
          onClick={closeForm}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-form-title"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 id="detail-form-title" className="font-display text-lg font-bold text-slate-900">
                {FORM_TITLES[showForm][editingId ? 1 : 0]}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fermer"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} noValidate className="space-y-4">
              {showForm === 'Cultures' && (
                <>
                  <div>
                    <label htmlFor="f-nom-culture" className={labelClass}>
                      Nom de la culture *
                    </label>
                    <input
                      id="f-nom-culture"
                      type="text"
                      value={formData.nom_culture}
                      onChange={(e) => updateField('nom_culture', e.target.value)}
                      required
                      maxLength={100}
                      placeholder="Ex: Olivier, Blé, Tomate"
                      className={inputClass(formErrors.nom_culture)}
                    />
                    <FieldError message={formErrors.nom_culture} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-semis" className={labelClass}>
                        Date de semis
                      </label>
                      <input
                        id="f-semis"
                        type="date"
                        value={formData.date_semis}
                        onChange={(e) => updateField('date_semis', e.target.value)}
                        className={inputClass(formErrors.date_semis)}
                      />
                      <FieldError message={formErrors.date_semis} />
                    </div>
                    <div>
                      <label htmlFor="f-recolte-prevue" className={labelClass}>
                        Récolte prévue
                      </label>
                      <input
                        id="f-recolte-prevue"
                        type="date"
                        value={formData.date_recolte_prevue}
                        min={formData.date_semis || undefined}
                        onChange={(e) => updateField('date_recolte_prevue', e.target.value)}
                        className={inputClass(formErrors.date_recolte_prevue)}
                      />
                      <FieldError message={formErrors.date_recolte_prevue} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="f-statut" className={labelClass}>
                      Statut
                    </label>
                    <select
                      id="f-statut"
                      value={formData.statut}
                      onChange={(e) => updateField('statut', e.target.value)}
                      className={`${inputClass(formErrors.statut)} bg-white`}
                    >
                      {STATUTS_CULTURE.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <FieldError message={formErrors.statut} />
                  </div>
                  <div>
                    <label htmlFor="f-notes" className={labelClass}>
                      Notes
                    </label>
                    <textarea
                      id="f-notes"
                      value={formData.notes}
                      onChange={(e) => updateField('notes', e.target.value)}
                      rows={2}
                      maxLength={1000}
                      placeholder="Notes..."
                      className={`${inputClass(formErrors.notes)} resize-none`}
                    />
                    <FieldError message={formErrors.notes} />
                  </div>
                </>
              )}

              {showForm === 'Interventions' && (
                <>
                  <fieldset>
                    <legend className={labelClass}>Type d&apos;intervention *</legend>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {TYPES_INTERVENTION.map((t) => {
                        const selected = formData.type === t;
                        return (
                          <button
                            type="button"
                            key={t}
                            onClick={() => updateField('type', t)}
                            aria-pressed={selected}
                            className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-[11px] font-semibold text-center leading-tight transition-all ${
                              selected
                                ? 'border-[#166534] bg-[#F0FDF4] ring-2 ring-[#166534]/20 text-[#166534]'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            <InterventionIcon type={t} size="sm" />
                            {t}
                          </button>
                        );
                      })}
                    </div>
                    <FieldError message={formErrors.type} />
                  </fieldset>
                  <div>
                    <label htmlFor="f-date-intervention" className={labelClass}>
                      Date *
                    </label>
                    <input
                      id="f-date-intervention"
                      type="date"
                      value={formData.date}
                      onChange={(e) => updateField('date', e.target.value)}
                      required
                      className={inputClass(formErrors.date)}
                    />
                    <FieldError message={formErrors.date} />
                  </div>
                  <div>
                    <label htmlFor="f-description-intervention" className={labelClass}>
                      Description
                    </label>
                    <textarea
                      id="f-description-intervention"
                      value={formData.description}
                      onChange={(e) => updateField('description', e.target.value)}
                      rows={2}
                      maxLength={1000}
                      className={`${inputClass(formErrors.description)} resize-none`}
                    />
                    <FieldError message={formErrors.description} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-produit" className={labelClass}>
                        Produit utilisé
                      </label>
                      <input
                        id="f-produit"
                        type="text"
                        value={formData.produit_utilise}
                        onChange={(e) => updateField('produit_utilise', e.target.value)}
                        maxLength={100}
                        className={inputClass(formErrors.produit_utilise)}
                      />
                      <FieldError message={formErrors.produit_utilise} />
                    </div>
                    <div>
                      <label htmlFor="f-dose" className={labelClass}>
                        Dose
                      </label>
                      <input
                        id="f-dose"
                        type="number"
                        step="any"
                        min="0"
                        max={MAX_DECIMAL}
                        inputMode="decimal"
                        value={formData.dose}
                        onChange={(e) => updateField('dose', e.target.value)}
                        placeholder="Ex : 2,5"
                        aria-describedby="f-dose-aide"
                        className={inputClass(formErrors.dose)}
                      />
                      <p id="f-dose-aide" className="mt-1 text-xs text-slate-400">
                        Nombre seul : précisez l'unité (L/ha, kg/ha…) dans la description.
                      </p>
                      <FieldError message={formErrors.dose} />
                    </div>
                  </div>
                </>
              )}

              {showForm === 'Récoltes' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-quantite" className={labelClass}>
                        Quantité (kg) *
                      </label>
                      <input
                        id="f-quantite"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={MAX_DECIMAL}
                        value={formData.quantite_kg}
                        onChange={(e) => updateField('quantite_kg', e.target.value)}
                        required
                        className={inputClass(formErrors.quantite_kg)}
                      />
                      <FieldError message={formErrors.quantite_kg} />
                    </div>
                    <div>
                      <label htmlFor="f-date-recolte" className={labelClass}>
                        Date *
                      </label>
                      <input
                        id="f-date-recolte"
                        type="date"
                        value={formData.date_recolte}
                        onChange={(e) => updateField('date_recolte', e.target.value)}
                        required
                        className={inputClass(formErrors.date_recolte)}
                      />
                      <FieldError message={formErrors.date_recolte} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-qualite" className={labelClass}>
                        Qualité
                      </label>
                      <select
                        id="f-qualite"
                        value={formData.qualite}
                        onChange={(e) => updateField('qualite', e.target.value)}
                        className={`${inputClass(formErrors.qualite)} bg-white`}
                      >
                        {QUALITES_RECOLTE.map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>
                      <FieldError message={formErrors.qualite} />
                    </div>
                    <div>
                      <label htmlFor="f-prix" className={labelClass}>
                        Prix unitaire (TND/kg)
                      </label>
                      <input
                        id="f-prix"
                        type="number"
                        step="0.01"
                        min="0"
                        max={MAX_DECIMAL}
                        value={formData.prix_vente_unitaire}
                        onChange={(e) => updateField('prix_vente_unitaire', e.target.value)}
                        className={inputClass(formErrors.prix_vente_unitaire)}
                      />
                      <FieldError message={formErrors.prix_vente_unitaire} />
                    </div>
                  </div>
                </>
              )}

              {showForm === 'Dépenses' && (
                <>
                  <div>
                    <label htmlFor="f-categorie" className={labelClass}>
                      Catégorie *
                    </label>
                    <select
                      id="f-categorie"
                      value={formData.categorie}
                      onChange={(e) => updateField('categorie', e.target.value)}
                      className={`${inputClass(formErrors.categorie)} bg-white`}
                    >
                      {CATEGORIES_DEPENSE.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <FieldError message={formErrors.categorie} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-montant" className={labelClass}>
                        Montant (TND) *
                      </label>
                      <input
                        id="f-montant"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={MAX_DECIMAL}
                        value={formData.montant}
                        onChange={(e) => updateField('montant', e.target.value)}
                        required
                        className={inputClass(formErrors.montant)}
                      />
                      <FieldError message={formErrors.montant} />
                    </div>
                    <div>
                      <label htmlFor="f-date-depense" className={labelClass}>
                        Date *
                      </label>
                      <input
                        id="f-date-depense"
                        type="date"
                        value={formData.date}
                        onChange={(e) => updateField('date', e.target.value)}
                        required
                        className={inputClass(formErrors.date)}
                      />
                      <FieldError message={formErrors.date} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="f-description-depense" className={labelClass}>
                      Description
                    </label>
                    <input
                      id="f-description-depense"
                      type="text"
                      value={formData.description}
                      onChange={(e) => updateField('description', e.target.value)}
                      maxLength={255}
                      placeholder="Ex: Achat engrais"
                      className={inputClass(formErrors.description)}
                    />
                    <FieldError message={formErrors.description} />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-[#166534] hover:bg-[#15803D] disabled:opacity-60 text-white font-semibold rounded-lg transition-all text-sm"
                >
                  {saving ? 'Enregistrement…' : editingId ? 'Enregistrer' : 'Ajouter'}
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-all text-sm"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

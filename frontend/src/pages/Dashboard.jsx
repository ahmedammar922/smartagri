import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  LuMap,
  LuSprout,
  LuPackage,
  LuWallet,
  LuArrowRight,
  LuPlus,
  LuTrendingUp,
  LuBell,
  LuChevronDown,
  LuChevronUp,
  LuMapPin,
} from 'react-icons/lu';
import { dashboardService, meteoService, parcelleService, errorMessage } from '../services/api';
import { DATA_CHANGED } from '../services/offlineSync';
import { alertKey } from '../constants/meteo';
import { formatDate, formatMois, formatNombre } from '../utils/format';
import InterventionIcon from '../components/InterventionIcon';
import WeatherAlert from '../components/WeatherAlert';
import PageLoader from '../components/PageLoader';
import toast from 'react-hot-toast';

const COLORS = ['#15803D', '#10B981', '#F59E0B', '#EA580C', '#0284C7', '#64748B'];
const ALERTS_PREVIEW = 3;
const PARCELLES_PREVIEW = 5;

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recoltesEvolution, setRecoltesEvolution] = useState([]);
  const [depensesRepartition, setDepensesRepartition] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [parcelles, setParcelles] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [alertsInfo, setAlertsInfo] = useState(null);
  const [dismissedAlerts, setDismissedAlerts] = useState([]);
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    const [statsRes, evolutionRes, repartitionRes, activityRes, parcellesRes] = await Promise.allSettled([
      dashboardService.getStats(),
      dashboardService.getRecoltesEvolution(),
      dashboardService.getDepensesRepartition(),
      dashboardService.getRecentActivity(),
      parcelleService.getAll(),
    ]);
    if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
    else toast.error(errorMessage(statsRes.reason, 'Erreur lors du chargement du tableau de bord'), { id: 'dashboard' });
    if (evolutionRes.status === 'fulfilled') {
      setRecoltesEvolution(evolutionRes.value.data.map((row) => ({ ...row, mois: formatMois(row.mois) })));
    }
    if (repartitionRes.status === 'fulfilled') setDepensesRepartition(repartitionRes.value.data);
    if (activityRes.status === 'fulfilled') setRecentActivity(activityRes.value.data);
    if (parcellesRes.status === 'fulfilled') setParcelles(parcellesRes.value.data);
    setLoading(false);

    // Alertes météo automatiques (gel, canicule, pluie) sur les parcelles géolocalisées.
    try {
      const alertsRes = await meteoService.getAlerts();
      setAlerts(alertsRes.data.alerts || []);
      setAlertsInfo(alertsRes.data.message || null);
    } catch (error) {
      setAlertsInfo(
        error.response?.status === 503
          ? error.response.data?.message || 'Alertes météo indisponibles : clé OpenWeatherMap non configurée.'
          : null
      );
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    window.addEventListener(DATA_CHANGED, loadDashboard);
    return () => window.removeEventListener(DATA_CHANGED, loadDashboard);
  }, [loadDashboard]);

  if (loading) return <PageLoader />;

  const activeAlerts = alerts.filter((a) => !dismissedAlerts.includes(alertKey(a)));
  const visibleAlerts = showAllAlerts ? activeAlerts : activeAlerts.slice(0, ALERTS_PREVIEW);
  const dangerCount = activeAlerts.filter((a) => a.severity === 'danger').length;

  const totalDepensesChart = depensesRepartition.reduce(
    (acc, item) => acc + parseFloat(item.total || 0),
    0
  );

  const parcellesResume = [...parcelles]
    .filter((p) => !String(p.id).startsWith('tmp-'))
    .sort((a, b) => Number(b.nb_cultures_actives || 0) - Number(a.nb_cultures_actives || 0))
    .slice(0, PARCELLES_PREVIEW);

  const statCards = [
    {
      label: 'Total Parcelles',
      value: stats?.total_parcelles || 0,
      sub: 'Parcelles enregistrées',
      icon: LuMap,
      iconClass: 'bg-[#DCFCE7] text-[#15803D]',
      badge: 'Exploitation active',
      badgeClass: 'bg-[#ECFDF5] text-[#065F46]',
    },
    {
      label: 'Cultures Actives',
      value: stats?.cultures_actives || 0,
      sub: 'Cycles en cours',
      icon: LuSprout,
      iconClass: 'bg-[#ECFDF5] text-[#059669]',
      badge: 'Suivi agronomique',
      badgeClass: 'bg-[#ECFDF5] text-[#065F46]',
    },
    {
      label: 'Récoltes ce mois',
      value: stats?.recoltes_ce_mois || 0,
      sub: 'Entrées enregistrées',
      icon: LuPackage,
      iconClass: 'bg-amber-50 text-amber-700',
      badge: 'Production',
      badgeClass: 'bg-amber-50 text-amber-800',
    },
    {
      label: 'Rentabilité Globale',
      value: `${formatNombre(stats?.rentabilite_globale || 0)} TND`,
      sub: 'Marge nette cumulée',
      icon: LuWallet,
      iconClass: 'bg-[#ECFDF5] text-[#065F46]',
      badge: (stats?.rentabilite_globale || 0) >= 0 ? 'Bénéficiaire' : 'Déficitaire',
      badgeClass:
        (stats?.rentabilite_globale || 0) >= 0
          ? 'bg-[#ECFDF5] text-[#065F46]'
          : 'bg-red-50 text-red-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Tableau de bord
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Vue d’ensemble agronomique et financière de votre exploitation
          </p>
        </div>
        <Link
          to="/parcelles?nouvelle=1"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white text-sm font-semibold rounded-lg shadow-xs transition-all w-fit"
        >
          <LuPlus className="w-4 h-4" />
          <span>Nouvelle Parcelle</span>
        </Link>
      </div>

      {/* Alertes météo en cours : notifications visuelles */}
      {activeAlerts.length > 0 && (
        <section className="space-y-2.5" aria-label="Alertes météo en cours">
          <div className="flex items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
              <span className="relative inline-flex">
                <LuBell className="w-4 h-4 text-[#D97706]" />
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {activeAlerts.length}
                </span>
              </span>
              <span className="ml-1">Alertes météo en cours</span>
              {dangerCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-semibold">
                  {dangerCount} critique{dangerCount > 1 ? 's' : ''}
                </span>
              )}
            </h2>
            {activeAlerts.length > ALERTS_PREVIEW && (
              <button
                type="button"
                onClick={() => setShowAllAlerts((value) => !value)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:text-[#15803D]"
              >
                {showAllAlerts ? (
                  <>
                    Réduire <LuChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Voir les {activeAlerts.length} alertes <LuChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
          {visibleAlerts.map((alert) => (
            <WeatherAlert
              key={alertKey(alert)}
              alert={alert}
              onDismiss={() => setDismissedAlerts((prev) => [...prev, alertKey(alert)])}
            />
          ))}
        </section>
      )}
      {activeAlerts.length === 0 && alertsInfo && (
        <p className="text-xs text-slate-500 bg-white border border-slate-200/80 rounded-lg px-3 py-2">{alertsInfo}</p>
      )}

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className="flex flex-col justify-between p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {card.label}
                  </span>
                  <div className={`w-10 h-10 rounded-xl ${card.iconClass} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {card.value}
                </div>
              </div>
              <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${card.badgeClass}`}>
                  {card.badge}
                </span>
                <span className="text-xs text-slate-400 truncate">{card.sub}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Two-Column Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Évolution des récoltes */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Évolution des récoltes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Quantités récoltées sur les 6 derniers mois (kg)
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <LuTrendingUp className="w-4 h-4" />
            </div>
          </div>

          {recoltesEvolution.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={recoltesEvolution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="mois" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total_kg" fill="#15803D" radius={[6, 6, 0, 0]} name="Quantité (kg)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center text-slate-400 text-sm bg-[#F7F8F5]/60 rounded-xl border border-dashed border-slate-200">
              Aucune donnée de récolte pour le moment
            </div>
          )}
        </div>

        {/* Répartition des dépenses */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Répartition des dépenses
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Total engagé :{' '}
              <span className="font-semibold text-slate-700 tabular-nums">
                {formatNombre(totalDepensesChart)} TND
              </span>
            </p>
          </div>

          {depensesRepartition.length > 0 ? (
            <>
              <div className="my-2">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={depensesRepartition}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                      dataKey="total"
                      nameKey="categorie"
                    >
                      {depensesRepartition.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `${formatNombre(value)} TND`}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {depensesRepartition.map((d, i) => {
                  const pct =
                    totalDepensesChart > 0
                      ? ((parseFloat(d.total) / totalDepensesChart) * 100).toFixed(0)
                      : 0;
                  return (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-slate-700 font-medium truncate">{d.categorie}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="text-slate-400 font-semibold">{pct}%</span>
                        <span className="text-slate-900 font-semibold">
                          {formatNombre(d.total)} TND
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-slate-400 text-sm bg-[#F7F8F5]/60 rounded-xl border border-dashed border-slate-200 mt-4">
              Aucune dépense enregistrée
            </div>
          )}
        </div>
      </section>

      {/* Résumé des parcelles */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Résumé des parcelles</h2>
            <p className="text-xs text-slate-500 mt-0.5">Cultures en cours et marge nette de chaque parcelle</p>
          </div>
          <Link
            to="/parcelles"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:text-[#15803D]"
          >
            <span>Toutes les parcelles ({parcelles.length})</span>
            <LuArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {parcellesResume.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {parcellesResume.map((p) => {
              const marge = parseFloat(p.total_revenus || 0) - parseFloat(p.total_depenses || 0);
              const actives = Number(p.nb_cultures_actives || 0);
              return (
                <Link
                  key={p.id}
                  to={`/parcelles/${p.id}`}
                  className="flex items-center justify-between gap-4 py-3 px-2 rounded-lg hover:bg-[#F7F8F5] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{p.nom}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {formatNombre(p.surface_ha)} ha
                      {p.type_sol ? ` · ${p.type_sol}` : ''} ·{' '}
                      {actives > 0
                        ? `${actives} culture${actives > 1 ? 's' : ''} en cours${p.cultures_en_cours ? ` (${p.cultures_en_cours})` : ''}`
                        : 'aucune culture en cours'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {p.latitude != null && (
                      <LuMapPin className="w-3.5 h-3.5 text-[#166534]" title="Géolocalisée : alertes météo actives" />
                    )}
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                        marge >= 0 ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {marge >= 0 ? '+' : ''}
                      {formatNombre(marge)} TND
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="text-slate-400 text-sm py-6 text-center">
            Aucune parcelle pour le moment : créez votre première parcelle.
          </p>
        )}
      </section>

      {/* Activité récente */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Activité récente du domaine
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dernières interventions culturales et récoltes enregistrées
            </p>
          </div>
          <Link
            to="/parcelles"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:text-[#15803D]"
          >
            <span>Voir les parcelles</span>
            <LuArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentActivity.length > 0 ? (
          <div className="space-y-2">
            {recentActivity.map((activity, i) => {
              const isRecolte = activity.type === 'recolte';
              return (
                <div
                  key={i}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl hover:bg-[#F7F8F5] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {isRecolte ? (
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-amber-50 text-amber-700">
                        <LuPackage className="w-4 h-4" />
                      </div>
                    ) : (
                      <InterventionIcon type={activity.label} />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {activity.label}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isRecolte
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {isRecolte ? 'Récolte' : 'Intervention'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {activity.parcelle}
                        {activity.description ? ` — ${activity.description}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-400 whitespace-nowrap tabular-nums">
                    {formatDate(activity.date)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-slate-400 text-sm py-8 text-center">
            Aucune activité récente. Commencez par créer une parcelle !
          </p>
        )}
      </section>
    </div>
  );
}

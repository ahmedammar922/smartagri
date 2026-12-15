import { useState, useEffect, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { LuDownload, LuTrendingUp, LuTrendingDown, LuWallet } from 'react-icons/lu';
import { dashboardService, exportService, errorMessage } from '../services/api';
import { DATA_CHANGED } from '../services/offlineSync';
import { todayInput } from '../utils/format';
import toast from 'react-hot-toast';

export default function Finances() {
  const [rentabiliteData, setRentabiliteData] = useState([]);
  const [depensesData, setDepensesData] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadFinances = useCallback(async () => {
    try {
      const [rentRes, depRes, statsRes] = await Promise.allSettled([
        dashboardService.getRentabiliteParcelles(),
        dashboardService.getDepensesRepartition(),
        dashboardService.getStats(),
      ]);
      if (rentRes.status === 'fulfilled') setRentabiliteData(rentRes.value.data);
      if (depRes.status === 'fulfilled') setDepensesData(depRes.value.data);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinances();
    window.addEventListener(DATA_CHANGED, loadFinances);
    return () => window.removeEventListener(DATA_CHANGED, loadFinances);
  }, [loadFinances]);

  const handleExport = async (type) => {
    setExporting(true);
    try {
      let response;
      let filename;
      if (type === 'rentabilite') {
        response = await exportService.rentabiliteCSV();
        filename = `smartagri_rentabilite_${todayInput()}.csv`;
      } else {
        response = await exportService.interventionsCSV();
        filename = `smartagri_interventions_${todayInput()}.csv`;
      }
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Export téléchargé !');
    } catch (error) {
      toast.error(errorMessage(error, "Erreur lors de l'export"));
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-t-[#166534]" />
      </div>
    );
  }

  const netMargin = stats?.rentabilite_globale || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Finances &amp; Rentabilité
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Analyse des revenus, charges et marges nettes par parcelle
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => handleExport('rentabilite')}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#166534] hover:bg-[#15803D] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-all"
          >
            <LuDownload className="w-4 h-4" />
            <span>Export Rentabilité CSV</span>
          </button>
          <button
            onClick={() => handleExport('interventions')}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold rounded-lg transition-all"
          >
            <LuDownload className="w-4 h-4" />
            <span>Export Interventions CSV</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Revenus
            </span>
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <LuTrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-[#15803D] tabular-nums">
            +{(stats?.total_revenus || 0).toLocaleString('fr-FR')} TND
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Dépenses
            </span>
            <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <LuTrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-red-600 tabular-nums">
            -{(stats?.total_depenses || 0).toLocaleString('fr-FR')} TND
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Marge Nette Globale
            </span>
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                netMargin >= 0 ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-red-50 text-red-600'
              }`}
            >
              <LuWallet className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`font-display text-2xl font-bold tabular-nums ${
              netMargin >= 0 ? 'text-[#065F46]' : 'text-red-600'
            }`}
          >
            {netMargin >= 0 ? '+' : ''}
            {netMargin.toLocaleString('fr-FR')} TND
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
          Rentabilité comparative par parcelle
        </h3>
        {rentabiliteData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={rentabiliteData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="nom" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(value) => `${parseFloat(value).toLocaleString('fr-FR')} TND`}
                contentStyle={{ borderRadius: '0.75rem', border: '1px solid #E2E8F0', fontSize: '12px' }}
              />
              <Legend />
              <Bar dataKey="revenus" fill="#15803D" name="Revenus" radius={[6, 6, 0, 0]} />
              <Bar dataKey="depenses" fill="#EA580C" name="Dépenses" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-slate-400 text-sm text-center py-10">Aucune donnée de rentabilité</p>
        )}
      </div>

      {/* Table détaillée */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
          Détail financier par parcelle
        </h3>
        {rentabiliteData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="text-left py-3 px-3 font-semibold">Parcelle</th>
                  <th className="text-right py-3 px-3 font-semibold">Revenus</th>
                  <th className="text-right py-3 px-3 font-semibold">Dépenses</th>
                  <th className="text-right py-3 px-3 font-semibold">Marge Nette</th>
                </tr>
              </thead>
              <tbody>
                {rentabiliteData.map((r, i) => (
                  <tr key={i} className="border-b border-slate-100 hover:bg-[#F7F8F5] transition-colors">
                    <td className="py-3.5 px-3 font-semibold text-slate-900">{r.nom}</td>
                    <td className="py-3.5 px-3 text-right text-[#15803D] font-medium tabular-nums">
                      +{parseFloat(r.revenus).toLocaleString('fr-FR')} TND
                    </td>
                    <td className="py-3.5 px-3 text-right text-red-600 font-medium tabular-nums">
                      -{parseFloat(r.depenses).toLocaleString('fr-FR')} TND
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-bold tabular-nums ${
                        r.marge_nette >= 0 ? 'text-[#065F46]' : 'text-red-700'
                      }`}
                    >
                      {r.marge_nette >= 0 ? '+' : ''}
                      {parseFloat(r.marge_nette).toLocaleString('fr-FR')} TND
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#F7F8F5] font-bold">
                  <td className="py-3.5 px-3 text-slate-900">TOTAL</td>
                  <td className="py-3.5 px-3 text-right text-[#15803D] tabular-nums">
                    +{(stats?.total_revenus || 0).toLocaleString('fr-FR')} TND
                  </td>
                  <td className="py-3.5 px-3 text-right text-red-600 tabular-nums">
                    -{(stats?.total_depenses || 0).toLocaleString('fr-FR')} TND
                  </td>
                  <td
                    className={`py-3.5 px-3 text-right tabular-nums ${
                      netMargin >= 0 ? 'text-[#065F46]' : 'text-red-700'
                    }`}
                  >
                    {netMargin >= 0 ? '+' : ''}
                    {netMargin.toLocaleString('fr-FR')} TND
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-400 text-sm text-center py-8">
            Ajoutez des parcelles avec des récoltes et dépenses pour voir les finances
          </p>
        )}
      </div>

      {/* Dépenses par catégorie */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
          Dépenses par catégorie
        </h3>
        {depensesData.length > 0 ? (
          <div className="space-y-4">
            {depensesData.map((d, i) => {
              const maxTotal = Math.max(...depensesData.map((x) => parseFloat(x.total)));
              const pct = maxTotal > 0 ? (parseFloat(d.total) / maxTotal) * 100 : 0;
              return (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-800">{d.categorie}</span>
                    <span className="text-slate-600 font-semibold tabular-nums">
                      {parseFloat(d.total).toLocaleString('fr-FR')} TND
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-[#15803D] h-2.5 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-slate-400 text-sm text-center py-8">Aucune dépense enregistrée</p>
        )}
      </div>
    </div>
  );
}

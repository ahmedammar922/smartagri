import { LuX } from 'react-icons/lu';
import { alertType, alertSeverity } from '../constants/meteo';

// Notification visuelle d'une alerte météo (gel, canicule, forte chaleur, pluie).
export default function WeatherAlert({ alert, onDismiss }) {
  const kind = alertType(alert.type);
  const tone = alertSeverity(alert.severity);
  const Icon = kind.icon;
  return (
    <div
      role="alert"
      className={`relative overflow-hidden rounded-xl border p-4 flex items-start justify-between gap-4 shadow-xs ${tone.box}`}
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${tone.bar}`} />
      <div className="flex items-start gap-3 pl-2 min-w-0">
        <div className={`p-2 rounded-lg shrink-0 ${tone.icon}`}>
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-0.5">
            <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/70">
              {tone.label} · {kind.label}
            </span>
            {alert.source === 'actuel' && <span className="text-[11px] font-semibold">En cours</span>}
          </div>
          <p className="text-sm font-medium">{alert.message}</p>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1.5 rounded-lg hover:bg-black/5 transition-colors shrink-0"
          aria-label="Masquer l'alerte"
        >
          <LuX className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

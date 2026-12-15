// Présentation des alertes météo (types produits par backend/src/utils/meteoAlerts.js).
import {
  LuSnowflake,
  LuFlame,
  LuThermometerSun,
  LuCloudRain,
  LuTriangleAlert,
  LuSun,
  LuCloudSun,
  LuCloud,
  LuCloudDrizzle,
  LuCloudLightning,
  LuCloudFog,
} from 'react-icons/lu';

export const ALERT_TYPES = {
  gel: { icon: LuSnowflake, label: 'Gel' },
  canicule: { icon: LuFlame, label: 'Canicule' },
  chaleur: { icon: LuThermometerSun, label: 'Forte chaleur' },
  pluie: { icon: LuCloudRain, label: 'Pluie' },
};

export const SEVERITIES = {
  danger: {
    label: 'Alerte critique',
    box: 'bg-red-50 border-red-200 text-red-900',
    bar: 'bg-red-600',
    icon: 'bg-red-100 text-red-700',
  },
  warning: {
    label: 'Vigilance météo',
    box: 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]',
    bar: 'bg-[#D97706]',
    icon: 'bg-[#FEF3C7] text-[#D97706]',
  },
  info: {
    label: 'Information',
    box: 'bg-sky-50 border-sky-200 text-sky-900',
    bar: 'bg-sky-600',
    icon: 'bg-sky-100 text-sky-700',
  },
};

export const alertType = (type) => ALERT_TYPES[type] || { icon: LuTriangleAlert, label: 'Alerte' };
export const alertSeverity = (severity) => SEVERITIES[severity] || SEVERITIES.info;
export const alertKey = (alert) => `${alert.parcelle_id}-${alert.type}-${alert.date_prevue}`;

// Icône d'après le code OpenWeatherMap ("10d" : pluie, "01n" : ciel clair…).
export const WEATHER_ICONS = {
  '01': LuSun,
  '02': LuCloudSun,
  '03': LuCloud,
  '04': LuCloud,
  '09': LuCloudDrizzle,
  '10': LuCloudRain,
  '11': LuCloudLightning,
  '13': LuSnowflake,
  '50': LuCloudFog,
};


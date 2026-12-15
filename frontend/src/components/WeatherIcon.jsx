import { LuCloudSun } from 'react-icons/lu';
import { WEATHER_ICONS } from '../constants/meteo';

// Icône du temps d'après le code OpenWeatherMap ("10d" : pluie, "01n" : ciel clair…).
export default function WeatherIcon({ code, className }) {
  const Icon = WEATHER_ICONS[String(code || '').slice(0, 2)] || LuCloudSun;
  return <Icon className={className} aria-hidden="true" />;
}

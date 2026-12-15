// Accès à l'API OpenWeatherMap avec mise en cache en base (§4.3 : appels optimisés).
//n3aytow lel api ta3 OpenWeatherMap 
const axios = require('axios');
const pool = require('../config/database');

const OPENWEATHER_BASE = 'https://api.openweathermap.org/data/2.5';
const CACHE_TTL_MINUTES = 30;
// Format unique pour chaque type : la météo actuelle et les prévisions sont
// toujours stockées avec les mêmes champs, quel que soit l'écran qui les demande.
const CACHE_TYPES = { current: 'current_v2', forecast: 'forecast_v2' };

class WeatherConfigError extends Error {}

function getApiKey() {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key || key.startsWith('your_')) {
    throw new WeatherConfigError(
      'Clé API OpenWeatherMap non configurée (OPENWEATHER_API_KEY dans backend/.env).'
    );
  }
  return key;
}

// Arrondi à 4 décimales (~11 m) : clé de cache stable quelle que soit la précision du GPS.
const cacheCoord = (value) => Math.round(Number(value) * 1e4) / 1e4;

async function readCache(lat, lon, type) {
  try {
    const result = await pool.query(
      `SELECT data FROM meteo_cache
       WHERE latitude = $1 AND longitude = $2 AND type = $3
         AND cached_at > NOW() - make_interval(mins => $4)
       ORDER BY cached_at DESC LIMIT 1`,
      [cacheCoord(lat), cacheCoord(lon), type, CACHE_TTL_MINUTES]
    );
    return result.rows[0]?.data ?? null;
  } catch (error) {
    console.error('Cache read error:', error.message);
    return null;
  }
}

async function writeCache(lat, lon, type, data) {
  try {
    await pool.query('DELETE FROM meteo_cache WHERE latitude = $1 AND longitude = $2 AND type = $3', [
      cacheCoord(lat),
      cacheCoord(lon),
      type,
    ]);
    await pool.query('INSERT INTO meteo_cache (latitude, longitude, type, data) VALUES ($1, $2, $3, $4)', [
      cacheCoord(lat),
      cacheCoord(lon),
      type,
      JSON.stringify(data),
    ]);
  } catch (error) {
    console.error('Cache write error:', error.message);
  }
}

async function callOpenWeather(endpoint, lat, lon) {
  const response = await axios.get(`${OPENWEATHER_BASE}/${endpoint}`, {
    params: { lat, lon, appid: getApiKey(), units: 'metric', lang: 'fr' },
    timeout: 10000,
  });
  return response.data;
}

// Météo actuelle normalisée.
async function getCurrent(lat, lon) {
  const cached = await readCache(lat, lon, CACHE_TYPES.current);
  if (cached) return { ...cached, from_cache: true };

  const data = await callOpenWeather('weather', lat, lon);
  const current = {
    temperature: data.main.temp,
    feels_like: data.main.feels_like,
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    wind_speed: data.wind?.speed ?? null,
    description: data.weather?.[0]?.description ?? '',
    icon: data.weather?.[0]?.icon ?? null,
    weather_main: data.weather?.[0]?.main ?? '',
    timezone: data.timezone ?? 0,
  };
  await writeCache(lat, lon, CACHE_TYPES.current, current);
  return current;
}

// Prévisions sur 5 jours, par pas de 3 heures, normalisées.
async function getForecast(lat, lon) {
  const cached = await readCache(lat, lon, CACHE_TYPES.forecast);
  if (cached) return { ...cached, from_cache: true };

  const data = await callOpenWeather('forecast', lat, lon);
  const forecast = {
    timezone: data.city?.timezone ?? 0,
    items: (data.list || []).map((item) => ({
      dt: item.dt,
      temp: item.main.temp,
      temp_min: item.main.temp_min,
      temp_max: item.main.temp_max,
      humidity: item.main.humidity,
      weather_main: item.weather?.[0]?.main ?? '',
      description: item.weather?.[0]?.description ?? '',
      icon: item.weather?.[0]?.icon ?? null,
      pop: item.pop ?? 0,
      rain_3h: item.rain?.['3h'] ?? 0,
    })),
  };
  await writeCache(lat, lon, CACHE_TYPES.forecast, forecast);
  return forecast;
}

// Résumé par jour (heure locale de la parcelle) pour l'affichage des prévisions.
function dailySummary(forecast, days = 5) {
  const offset = forecast.timezone || 0;
  const byDay = new Map();

  for (const item of forecast.items) {
    const local = new Date((item.dt + offset) * 1000);
    const date = local.toISOString().slice(0, 10);
    const distanceToNoon = Math.abs(local.getUTCHours() - 12);
    let day = byDay.get(date);
    if (!day) {
      day = { date, temp_min: item.temp_min, temp_max: item.temp_max, pop: 0, pluie_mm: 0, distanceToNoon: 99 };
      byDay.set(date, day);
    }
    day.temp_min = Math.min(day.temp_min, item.temp_min);
    day.temp_max = Math.max(day.temp_max, item.temp_max);
    day.pop = Math.max(day.pop, item.pop);
    day.pluie_mm += item.rain_3h;
    // Le ciel affiché est celui de la mi-journée.
    if (distanceToNoon < day.distanceToNoon) {
      day.distanceToNoon = distanceToNoon;
      day.description = item.description;
      day.icon = item.icon;
      day.humidity = item.humidity;
    }
  }

  return [...byDay.values()].slice(0, days).map(({ distanceToNoon, ...day }) => ({
    ...day,
    pluie_mm: Math.round(day.pluie_mm * 10) / 10,
  }));
}

module.exports = { getCurrent, getForecast, dailySummary, WeatherConfigError, CACHE_TTL_MINUTES };

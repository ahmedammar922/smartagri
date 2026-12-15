// Calcul des alertes météo agricoles (F08) à partir des prévisions OpenWeatherMap.
// Fonction pure : facile à tester, aucune dépendance réseau ou base de données.

const SEUILS = {
  GEL: 2, // °C : risque de gel (gelée au sol) dès 2 °C
  CHALEUR: 35, // °C : forte chaleur
  CANICULE: 40, // °C : canicule
  PROBA_PLUIE: 0.6, // probabilité de précipitation (0 à 1)
};
const HORIZON_HEURES = 72; // alertes sur les 3 prochains jours
const METEO_PLUIE = new Set(['Rain', 'Thunderstorm', 'Drizzle']);
const ORDRE_GRAVITE = { danger: 0, warning: 1, info: 2 };

const arrondi = (n) => Math.round(n * 10) / 10;
const degres = (n) => `${arrondi(n).toLocaleString('fr-FR')} °C`;

// Date lisible à l'heure locale de la parcelle (décalage fourni par OpenWeatherMap).
function dateLocale(dt, decalageSecondes) {
  return new Date((dt + decalageSecondes) * 1000).toLocaleString('fr-FR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * @param {object} params
 * @param {{id:number, nom:string}} params.parcelle
 * @param {object|null} params.current  météo actuelle normalisée (weatherService.getCurrent)
 * @param {object|null} params.forecast prévisions normalisées (weatherService.getForecast)
 * @param {number} [params.now] horodatage en ms (injectable pour les tests)
 * @returns {Array<object>} alertes gel / canicule / chaleur / pluie
 */
function analyserMeteo({ parcelle, current, forecast, now = Date.now() }) {
  const maintenant = Math.floor(now / 1000);
  const decalage = forecast?.timezone ?? current?.timezone ?? 0;
  const limite = maintenant + HORIZON_HEURES * 3600;

  const points = [];
  if (current && Number.isFinite(current.temperature)) {
    points.push({
      dt: maintenant,
      temp_min: current.temperature,
      temp_max: current.temperature,
      weather_main: current.weather_main || '',
      pop: 0,
      actuel: true,
    });
  }
  for (const item of forecast?.items ?? []) {
    if (item.dt > maintenant - 3 * 3600 && item.dt <= limite) points.push(item);
  }
  if (points.length === 0) return [];

  const nom = `"${parcelle.nom}"`;
  const quand = (p) => (p.actuel ? 'en ce moment' : `le ${dateLocale(p.dt, decalage)}`);
  const alerte = (p, type, severity, temperature, message) => ({
    parcelle_id: parcelle.id,
    parcelle_nom: parcelle.nom,
    type,
    severity,
    temperature: temperature === null ? null : arrondi(temperature),
    // Les alertes « en cours » sont datées à l'heure pleine : une seule par heure.
    date_prevue: new Date((p.actuel ? Math.floor(maintenant / 3600) * 3600 : p.dt) * 1000).toISOString(),
    source: p.actuel ? 'actuel' : 'prevision',
    message,
  });

  const alertes = [];

  const plusFroid = points.reduce((a, b) => (b.temp_min < a.temp_min ? b : a));
  if (plusFroid.temp_min <= SEUILS.GEL) {
    alertes.push(alerte(plusFroid, 'gel', 'danger', plusFroid.temp_min, plusFroid.actuel
      ? `❄️ Gel en cours sur ${nom} : ${degres(plusFroid.temp_min)}`
      : `❄️ Risque de gel sur ${nom} ${quand(plusFroid)} : ${degres(plusFroid.temp_min)} prévus`));
  }

  const plusChaud = points.reduce((a, b) => (b.temp_max > a.temp_max ? b : a));
  if (plusChaud.temp_max >= SEUILS.CANICULE) {
    alertes.push(alerte(plusChaud, 'canicule', 'danger', plusChaud.temp_max, plusChaud.actuel
      ? `🔥 Canicule en cours sur ${nom} : ${degres(plusChaud.temp_max)}`
      : `🔥 Canicule prévue sur ${nom} ${quand(plusChaud)} : ${degres(plusChaud.temp_max)}`));
  } else if (plusChaud.temp_max >= SEUILS.CHALEUR) {
    alertes.push(alerte(plusChaud, 'chaleur', 'warning', plusChaud.temp_max, plusChaud.actuel
      ? `☀️ Forte chaleur sur ${nom} : ${degres(plusChaud.temp_max)}`
      : `☀️ Forte chaleur prévue sur ${nom} ${quand(plusChaud)} : ${degres(plusChaud.temp_max)}`));
  }

  const pluie = points.find(
    (p) => METEO_PLUIE.has(p.weather_main) && (p.actuel || (p.pop ?? 0) >= SEUILS.PROBA_PLUIE)
  );
  if (pluie) {
    alertes.push(alerte(pluie, 'pluie', 'info', null, pluie.actuel
      ? `🌧️ Pluie en cours sur ${nom}`
      : `🌧️ Pluie prévue sur ${nom} ${quand(pluie)} (probabilité ${Math.round(pluie.pop * 100)} %)`));
  }

  return alertes;
}

// Les plus graves d'abord, puis les plus proches dans le temps.
function trierAlertes(alertes) {
  return [...alertes].sort(
    (a, b) =>
      ORDRE_GRAVITE[a.severity] - ORDRE_GRAVITE[b.severity] ||
      a.date_prevue.localeCompare(b.date_prevue)
  );
}

module.exports = { analyserMeteo, trierAlertes, SEUILS, HORIZON_HEURES };

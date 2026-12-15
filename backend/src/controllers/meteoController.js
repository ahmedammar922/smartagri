const pool = require('../config/database');
const weather = require('../services/weatherService');
const { analyserMeteo, trierAlertes } = require('../utils/meteoAlerts');

async function findParcelle(parcelleId, userId) {
  const result = await pool.query(
    'SELECT id, nom, latitude, longitude FROM parcelles WHERE id = $1 AND id_utilisateur = $2',
    [parcelleId, userId]
  );
  return result.rows[0] || null;
}

const hasCoordinates = (parcelle) => parcelle.latitude !== null && parcelle.longitude !== null;

function sendWeatherError(res, error, message) {
  if (error instanceof weather.WeatherConfigError) {
    return res.status(503).json({ message: error.message });
  }
  console.error('Weather API error:', error.message);
  return res.status(502).json({ message });
}

// Une même alerte (parcelle, type, date prévue) n'est enregistrée qu'une fois.
async function storeAlerts(alerts, userId) {
  for (const alert of alerts) {
    try {
      await pool.query(
        `INSERT INTO alertes_meteo (type_alerte, niveau, message, temperature, date_prevue, id_parcelle, id_utilisateur)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id_parcelle, type_alerte, date_prevue) DO NOTHING`,
        [alert.type, alert.severity, alert.message, alert.temperature, alert.date_prevue, alert.parcelle_id, userId]
      );
    } catch (error) {
      console.error('Alert store error:', error.message);
    }
  }
}

async function alertsForParcelle(parcelle) {
  const [current, forecast] = await Promise.all([
    weather.getCurrent(parcelle.latitude, parcelle.longitude),
    weather.getForecast(parcelle.latitude, parcelle.longitude),
  ]);
  return analyserMeteo({ parcelle, current, forecast });
}

// GET - Météo actuelle d'une parcelle
exports.getCurrentWeather = async (req, res, next) => {
  let parcelle;
  try {
    parcelle = await findParcelle(req.params.parcelleId, req.user.id);
  } catch (error) {
    return next(error);
  }
  if (!parcelle) return res.status(404).json({ message: 'Parcelle non trouvée.' });
  if (!hasCoordinates(parcelle)) {
    return res.status(400).json({ message: 'Coordonnées GPS manquantes pour cette parcelle.' });
  }

  try {
    const current = await weather.getCurrent(parcelle.latitude, parcelle.longitude);
    res.json({ parcelle: parcelle.nom, ...current });
  } catch (error) {
    sendWeatherError(res, error, 'Erreur lors de la récupération des données météo.');
  }
};

// GET - Prévisions sur 5 jours d'une parcelle
exports.getForecast = async (req, res, next) => {
  let parcelle;
  try {
    parcelle = await findParcelle(req.params.parcelleId, req.user.id);
  } catch (error) {
    return next(error);
  }
  if (!parcelle) return res.status(404).json({ message: 'Parcelle non trouvée.' });
  if (!hasCoordinates(parcelle)) {
    return res.status(400).json({ message: 'Coordonnées GPS manquantes pour cette parcelle.' });
  }

  try {
    const forecast = await weather.getForecast(parcelle.latitude, parcelle.longitude);
    res.json({
      parcelle: parcelle.nom,
      forecasts: weather.dailySummary(forecast),
      from_cache: Boolean(forecast.from_cache),
    });
  } catch (error) {
    sendWeatherError(res, error, 'Erreur lors de la récupération des prévisions.');
  }
};

// GET - Alertes (gel, canicule, chaleur, pluie) d'une parcelle
exports.getParcelleAlerts = async (req, res, next) => {
  let parcelle;
  try {
    parcelle = await findParcelle(req.params.parcelleId, req.user.id);
  } catch (error) {
    return next(error);
  }
  if (!parcelle) return res.status(404).json({ message: 'Parcelle non trouvée.' });
  if (!hasCoordinates(parcelle)) return res.json({ alerts: [], total: 0 });

  try {
    const alerts = trierAlertes(await alertsForParcelle(parcelle));
    await storeAlerts(alerts, req.user.id);
    res.json({ alerts, total: alerts.length });
  } catch (error) {
    sendWeatherError(res, error, 'Erreur lors de la vérification des alertes.');
  }
};

// GET - Alertes de toutes les parcelles géolocalisées de l'utilisateur
exports.getAlerts = async (req, res, next) => {
  let parcelles;
  try {
    //await attends le résultat avant de continuer
    const result = await pool.query(
      `SELECT id, nom, latitude, longitude FROM parcelles
       WHERE id_utilisateur = $1 AND latitude IS NOT NULL AND longitude IS NOT NULL
       ORDER BY nom`,
      [req.user.id]
    );
    parcelles = result.rows; //array de parcelles 
  } catch (error) {
    return next(error);
  }

  if (parcelles.length === 0) {
    return res.json({ alerts: [], total: 0, message: 'Ajoutez les coordonnées GPS de vos parcelles pour recevoir les alertes de gel, canicule et pluie.' });
  }

  try {
    const results = await Promise.all(
      parcelles.map(async (parcelle) => {
        try {
          return await alertsForParcelle(parcelle);
        } catch (error) {
          if (error instanceof weather.WeatherConfigError) throw error;
          console.error(`Weather error for parcelle ${parcelle.id}:`, error.message);
          return [];
        }
      })
    );
    const alerts = trierAlertes(results.flat());
    await storeAlerts(alerts, req.user.id);
    res.json({ alerts, total: alerts.length });
  } catch (error) {
    sendWeatherError(res, error, 'Erreur lors de la vérification des alertes.');
  }
};

// GET - Historique des alertes enregistrées
exports.getAlertHistory = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT a.*, p.nom AS parcelle_nom FROM alertes_meteo a
       JOIN parcelles p ON a.id_parcelle = p.id
       WHERE a.id_utilisateur = $1
       ORDER BY a.date DESC LIMIT 50`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

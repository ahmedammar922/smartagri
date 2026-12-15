const express = require('express');
const router = express.Router();
const meteoController = require('../controllers/meteoController');
const { auth } = require('../middleware/auth');
const rules = require('../validators');

router.use(auth);

// GET /api/meteo/alerts/all - Alertes (prévisions) pour toutes les parcelles
router.get('/alerts/all', meteoController.getAlerts);

// GET /api/meteo/alerts/history - Historique des alertes enregistrées
router.get('/alerts/history', meteoController.getAlertHistory);

// GET /api/meteo/:parcelleId/current - Météo actuelle
router.get('/:parcelleId/current', rules.ids('parcelleId'), meteoController.getCurrentWeather);

// GET /api/meteo/:parcelleId/forecast - Prévisions 5 jours
router.get('/:parcelleId/forecast', rules.ids('parcelleId'), meteoController.getForecast);

// GET /api/meteo/:parcelleId/alerts - Alertes de la parcelle
router.get('/:parcelleId/alerts', rules.ids('parcelleId'), meteoController.getParcelleAlerts);

module.exports = router;

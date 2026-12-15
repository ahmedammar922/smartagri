const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { auth } = require('../middleware/auth');

router.use(auth);

// GET /api/dashboard/stats
router.get('/stats', dashboardController.getDashboardStats);

// GET /api/dashboard/recoltes-evolution
router.get('/recoltes-evolution', dashboardController.getRecoltesEvolution);

// GET /api/dashboard/depenses-repartition
router.get('/depenses-repartition', dashboardController.getDepensesRepartition);

// GET /api/dashboard/rentabilite-parcelles
router.get('/rentabilite-parcelles', dashboardController.getRentabiliteParParcelle);

// GET /api/dashboard/recent-activity
router.get('/recent-activity', dashboardController.getRecentActivity);

module.exports = router;

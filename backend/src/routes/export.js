const express = require('express');
const router = express.Router();
const exportController = require('../controllers/exportController');
const { auth } = require('../middleware/auth');

router.use(auth);

// GET /api/export/rentabilite-csv
router.get('/rentabilite-csv', exportController.exportCSV);

// GET /api/export/interventions-csv
router.get('/interventions-csv', exportController.exportInterventionsCSV);

module.exports = router;

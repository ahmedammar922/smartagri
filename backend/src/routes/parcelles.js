const express = require('express');
const router = express.Router();
const parcelleController = require('../controllers/parcelleController');
const dataController = require('../controllers/parcelleDataController');
const { auth } = require('../middleware/auth');
const rules = require('../validators');

// Toutes les routes nécessitent authentification
router.use(auth);

// === PARCELLES ===
router.get('/', parcelleController.getAll);
router.get('/:id', rules.ids('id'), parcelleController.getById);
router.post('/', rules.parcelle(), parcelleController.create);
router.put('/:id', rules.parcelle('id'), parcelleController.update);
router.delete('/:id', rules.ids('id'), parcelleController.remove);
router.get('/:id/rentabilite', rules.ids('id'), parcelleController.getRentabilite);

// === CULTURES ===
router.get('/:parcelleId/cultures', rules.ids('parcelleId'), dataController.getCultures);
router.post('/:parcelleId/cultures', rules.culture('parcelleId'), dataController.createCulture);
router.put('/:parcelleId/cultures/:id', rules.culture('parcelleId', 'id'), dataController.updateCulture);
router.delete('/:parcelleId/cultures/:id', rules.ids('parcelleId', 'id'), dataController.deleteCulture);

// === INTERVENTIONS ===
router.get('/:parcelleId/interventions', rules.ids('parcelleId'), dataController.getInterventions);
router.post('/:parcelleId/interventions', rules.intervention('parcelleId'), dataController.createIntervention);
router.put('/:parcelleId/interventions/:id', rules.intervention('parcelleId', 'id'), dataController.updateIntervention);
router.delete('/:parcelleId/interventions/:id', rules.ids('parcelleId', 'id'), dataController.deleteIntervention);

// === RECOLTES ===
router.get('/:parcelleId/recoltes', rules.ids('parcelleId'), dataController.getRecoltes);
router.post('/:parcelleId/recoltes', rules.recolte('parcelleId'), dataController.createRecolte);
router.put('/:parcelleId/recoltes/:id', rules.recolte('parcelleId', 'id'), dataController.updateRecolte);
router.delete('/:parcelleId/recoltes/:id', rules.ids('parcelleId', 'id'), dataController.deleteRecolte);

// === DEPENSES ===
router.get('/:parcelleId/depenses', rules.ids('parcelleId'), dataController.getDepenses);
router.post('/:parcelleId/depenses', rules.depense('parcelleId'), dataController.createDepense);
router.put('/:parcelleId/depenses/:id', rules.depense('parcelleId', 'id'), dataController.updateDepense);
router.delete('/:parcelleId/depenses/:id', rules.ids('parcelleId', 'id'), dataController.deleteDepense);

module.exports = router;

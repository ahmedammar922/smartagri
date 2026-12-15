const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { auth, adminOnly } = require('../middleware/auth');
const rules = require('../validators');

// Toutes les routes nécessitent auth + admin
router.use(auth);
router.use(adminOnly);

// GET /api/admin/users
router.get('/users', adminController.getAllUsers);

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', rules.updateRole, adminController.updateUserRole);

// DELETE /api/admin/users/:id
router.delete('/users/:id', rules.ids('id'), adminController.deleteUser);

// GET /api/admin/stats
router.get('/stats', adminController.getGlobalStats);

module.exports = router;

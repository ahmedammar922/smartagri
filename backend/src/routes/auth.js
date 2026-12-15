const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { auth } = require('../middleware/auth');
const rules = require('../validators');

// POST /api/auth/register
router.post('/register', rules.register, authController.register);

// POST /api/auth/login
router.post('/login', rules.login, authController.login);

// GET /api/auth/profile
router.get('/profile', auth, authController.getProfile);

// PUT /api/auth/profile
router.put('/profile', auth, rules.updateProfile, authController.updateProfile);

module.exports = router;

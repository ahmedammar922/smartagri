require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const sanitizeBody = require('./middleware/sanitize');
const authRoutes = require('./routes/auth'); //les routes mte3 authentification (login, register, logout, reset password, etc.) nhotohem fel varaible he4i 
const parcelleRoutes = require('./routes/parcelles');
const meteoRoutes = require('./routes/meteo');
const dashboardRoutes = require('./routes/dashboard');
const adminRoutes = require('./routes/admin');
const exportRoutes = require('./routes/export');

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET manquant : définissez-le dans backend/.env (voir .env.example).');
}

const app = express(); // Création de l'application Express (application web backend golobale )
const PORT = process.env.PORT || 5000; // Port par défaut pour le serveur backend

// Origines autorisées : CORS_ORIGINS="https://mon-domaine.tn,http://localhost:3000"
// wahdidin ily nejmo ycomunciow m3a lbackend (5173 ta3 postgressql, 3000 ta3 react, 4173 ta3 vite)
const DEFAULT_ORIGINS = ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:4173'];

const allowedOrigins = process.env.CORS_ORIGINS //process est un objet global de Node.js
  ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : DEFAULT_ORIGINS;

// Middleware (mabinet frontend w backend) : sécurité, CORS, journalisation, parsing JSON et URL-encoded, sanitation des données

app.use(helmet());//est un middleware de sécurité pour Express. Il ajoute automatiquement à chaque réponse du serveur des en-têtes HTTP de sécurité, qui demandent au navigateur de bloquer certaines attaques courantes.
app.use(cors({ origin: allowedOrigins, credentials: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeBody);

// Routes (chnowma les routes li yetsajlou fel backend)
//app est mon serveur Expres
app.use('/api/auth', authRoutes); // toute requête dont l'URL commence par /api/auth, envoie-la au routeur authRoutes
app.use('/api/parcelles', parcelleRoutes);
app.use('/api/meteo', meteoRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/export', exportRoutes);

// Route de test

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: '🌱 SmartAgri API is running!',
    timestamp: new Date().toISOString(),
  });
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route non trouvée.' });
});

// Gestion globale des erreurs
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Données JSON invalides.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Données trop volumineuses.' });
  }
  console.error('Server error:', err);
  res.status(500).json({ message: 'Erreur interne du serveur.' });
});

if (require.main === module) {
  //bech nlanci server backend
  app.listen(PORT, () => {
    console.log(`\n🌱 SmartAgri Backend API`);
    console.log(`📡 Server running on http://localhost:${PORT}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
    console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}\n`);
  });
}

module.exports = app;

//bech t3ayt lel postgrassql 
require('dotenv').config();
const { Pool, types } = require('pg');

// Les colonnes DATE sont renvoyées telles quelles ("AAAA-MM-JJ").
// Par défaut, pg les convertit en Date à minuit heure locale : une fois
// sérialisées en JSON (UTC), elles affichent la veille en Tunisie (UTC+1)
// et chaque modification reculait la date d'un jour.
types.setTypeParser(1082, (value) => value);


// Connexion à la base de données PostgreSQL (mdp sgbd ta3i )
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'smartagri',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

pool.on('connect', () => {
  if (process.env.NODE_ENV !== 'test') console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL connection error:', err);
});

module.exports = pool;

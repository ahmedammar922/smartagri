// Crée la base de test si besoin et y applique le schéma.
const { Client } = require('pg');

module.exports = async () => {
  require('./env');
  const connection = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  };

  const admin = new Client({ ...connection, database: 'postgres' });
  try {
    await admin.connect();
  } catch (error) {
    throw new Error(
      `Connexion à PostgreSQL impossible (${connection.host}:${connection.port}) : ${error.message}\n` +
      'Les tests ont besoin d’un serveur PostgreSQL : vérifiez DB_HOST, DB_PORT, DB_USER et DB_PASSWORD dans backend/.env.'
    );
  }
  // La base de test est toujours en UTF8 (emojis des alertes, texte en arabe).
  const existing = await admin.query(
    'SELECT pg_encoding_to_char(encoding) AS encoding FROM pg_database WHERE datname = $1',
    [process.env.DB_NAME]
  );
  if (existing.rows.length > 0 && existing.rows[0].encoding !== 'UTF8') {
    await admin.query(`DROP DATABASE "${process.env.DB_NAME}"`);
  }
  if (existing.rows.length === 0 || existing.rows[0].encoding !== 'UTF8') {
    await admin.query(
      `CREATE DATABASE "${process.env.DB_NAME}" ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`
    );
  }
  await admin.end();

  const { initSQL } = require('../../src/database/init');
  const client = new Client({ ...connection, database: process.env.DB_NAME });
  await client.connect();
  await client.query(initSQL);
  await client.end();
};

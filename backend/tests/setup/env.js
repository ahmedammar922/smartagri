// Environnement des tests : base dédiée, jamais la base de développement.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secret-de-test-smartagri';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DB_NAME = process.env.DB_NAME_TEST || 'smartagri_test';
process.env.OPENWEATHER_API_KEY = 'cle-de-test';
delete process.env.ADMIN_EMAIL;
delete process.env.ADMIN_PASSWORD;

if (!/^[a-z0-9_]+_test$/i.test(process.env.DB_NAME)) {
  throw new Error('La base de test doit se terminer par "_test" (ses tables sont vidées). Vérifiez DB_NAME_TEST.');
}

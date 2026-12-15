// Crée (ou promeut) un administrateur.
// Usage : npm run admin:create -- <email> <mot_de_passe> [nom]
require('dotenv').config();
const pool = require('../config/database');
const { ensureAdmin } = require('./admin');

(async () => {
  const [email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD, ...nameParts] =
    process.argv.slice(2);
  const nom = nameParts.join(' ') || process.env.ADMIN_NOM;

  if (!email) {
    console.error('Usage : npm run admin:create -- <email> <mot_de_passe> [nom]');
    process.exitCode = 1;
    await pool.end();
    return;
  }

  try {
    const result = await ensureAdmin(pool, { email, password, nom });
    console.log(
      result === 'created'
        ? `✅ Administrateur créé : ${email}`
        : `✅ Le compte ${email} a maintenant le rôle administrateur.`
    );
  } catch (error) {
    console.error('❌', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();

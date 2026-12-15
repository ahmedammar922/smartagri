const bcrypt = require('bcryptjs');

// Crée le compte administrateur, ou donne le rôle admin à un compte existant
// (sans toucher à son mot de passe).
async function ensureAdmin(db, { email, password, nom }) {
  const existing = await db.query('SELECT id FROM utilisateurs WHERE LOWER(email) = LOWER($1)', [email]);
  if (existing.rows.length > 0) {
    await db.query("UPDATE utilisateurs SET role = 'admin' WHERE id = $1", [existing.rows[0].id]);
    return 'promoted';
  }

  if (typeof password !== 'string' || password.length < 6) {
    throw new Error('Le mot de passe administrateur doit contenir au moins 6 caractères.');
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  await db.query(
    "INSERT INTO utilisateurs (nom, email, mot_de_passe, role) VALUES ($1, $2, $3, 'admin')",
    [nom || 'Administrateur', email, hashedPassword]
  );
  return 'created';
}

module.exports = { ensureAdmin };

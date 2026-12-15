const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Vérifie le token JWT puis recharge l'utilisateur depuis la base :
// un compte supprimé ou un rôle modifié par l'administrateur est pris en compte
// immédiatement, sans attendre l'expiration du token.
const auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Accès refusé. Token manquant.' });
  }

  let payload;
  try {
    payload = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Token invalide ou expiré.' });
  }

  try {
    const result = await pool.query('SELECT id, email, role FROM utilisateurs WHERE id = $1', [payload.id]);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Compte introuvable ou supprimé.' });
    }
    req.user = result.rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès réservé aux administrateurs.' });
  }
  next();
};

module.exports = { auth, adminOnly };

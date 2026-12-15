//contollers ycomnincow back m3a base donnes
//implimentattion 
//couche bin bd w routes mte3i 
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const EMAIL_TAKEN = 'Cet email est déjà utilisé.';

//chaine de caracter chiffre 
function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET, // clé secrète pour signer le token (à garder confidentielle)(chiffrage)(mafama hata serveur a5r yejem yafhemha)
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

const publicUser = (user) => ({
  id: user.id,
  nom: user.nom,
  email: user.email,
  role: user.role,
  date_inscription: user.date_inscription,
});

// Inscription
//req = requete  ily bech tjy mel front   w res = reponse chnowa ena bech nb3th  
exports.register = async (req, res) => {
  try {
    const { nom, email, mot_de_passe } = req.body;

    // Vérifier si l'email existe déjà (sans tenir compte des majuscules)
    const existing = await pool.query('SELECT id FROM utilisateurs WHERE LOWER(email) = LOWER($1)', [email]);//9ADECH  MEN LOGNE MAWJODIN FEL BD B MAIL HAKA 
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: EMAIL_TAKEN });
    }

    // Hasher le mot de passe (bcrypt)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(mot_de_passe, salt);

    const result = await pool.query(
      'INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES ($1, $2, $3) RETURNING id, nom, email, date_inscription, role',
      [nom, email, hashedPassword]
    );
    const user = result.rows[0];

    //ili bech nab3thou mel back l front (token w user) sous format json
    res.status(201).json({
      message: 'Inscription réussie !',
      user: publicUser(user),
      token: signToken(user),
    });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: EMAIL_TAKEN });
    console.error('Register error:', error);
    res.status(500).json({ message: "Erreur serveur lors de l'inscription." });
  }
};

// Connexion
exports.login = async (req, res) => {
  try {
    const { email, mot_de_passe } = req.body;  

    const result = await pool.query(
      'SELECT * FROM utilisateurs WHERE LOWER(email) = LOWER($1) ORDER BY id LIMIT 1',
      [email]
    );
    const user = result.rows[0]; //star lowl 5ater fy halet login 3ana star wahed
    const isMatch = user ? await bcrypt.compare(mot_de_passe, user.mot_de_passe) : false; // bech n9arno  mot de passe  apres hachage 
    if (!isMatch) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    res.json({
      message: 'Connexion réussie !',
      user: publicUser(user),
      token: signToken(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la connexion.' });
  }
};

// Profil
exports.getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nom, email, date_inscription, role FROM utilisateurs WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// Modifier le profil
exports.updateProfile = async (req, res) => {
  try {
    const { nom = null, email = null } = req.body;

    if (email) {
      const taken = await pool.query(
        'SELECT id FROM utilisateurs WHERE LOWER(email) = LOWER($1) AND id <> $2',
        [email, req.user.id]
      );
      if (taken.rows.length > 0) {
        return res.status(409).json({ message: 'Cet email est déjà utilisé par un autre compte.' });
      }
    }

    const result = await pool.query(
      `UPDATE utilisateurs SET nom = COALESCE($1, nom), email = COALESCE($2, email)
       WHERE id = $3 RETURNING id, nom, email, role, date_inscription`,
      [nom, email, req.user.id]
    );
    res.json({ message: 'Profil mis à jour.', user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Cet email est déjà utilisé par un autre compte.' });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

const pool = require('../config/database');

// Vérifier que la parcelle appartient à l'utilisateur
async function checkParcelleOwnership(parcelleId, userId) {
  const result = await pool.query(
    'SELECT id FROM parcelles WHERE id = $1 AND id_utilisateur = $2',
    [parcelleId, userId]
  );
  return result.rows.length > 0;
}

// ==================== CULTURES ====================
exports.getCultures = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'SELECT * FROM cultures WHERE id_parcelle = $1 ORDER BY date_semis DESC',
      [req.params.parcelleId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get cultures error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.createCulture = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { nom_culture, date_semis, date_recolte_prevue, statut, notes } = req.body;
    const result = await pool.query(
      `INSERT INTO cultures (nom_culture, date_semis, date_recolte_prevue, statut, notes, id_parcelle)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [nom_culture, date_semis, date_recolte_prevue, statut || 'en_cours', notes, req.params.parcelleId]
    );
    res.status(201).json({ message: 'Culture ajoutée.', culture: result.rows[0] });
  } catch (error) {
    console.error('Create culture error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.updateCulture = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { nom_culture, date_semis, date_recolte_prevue, statut, notes } = req.body;
    const result = await pool.query(
      `UPDATE cultures SET nom_culture = $1, date_semis = $2, date_recolte_prevue = $3, 
       statut = COALESCE($4, statut), notes = $5 WHERE id = $6 AND id_parcelle = $7 RETURNING *`,
      [nom_culture, date_semis, date_recolte_prevue, statut, notes, req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Culture non trouvée.' });
    res.json({ message: 'Culture mise à jour.', culture: result.rows[0] });
  } catch (error) {
    console.error('Update culture error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.deleteCulture = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'DELETE FROM cultures WHERE id = $1 AND id_parcelle = $2 RETURNING id',
      [req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Culture non trouvée.' });
    res.json({ message: 'Culture supprimée.' });
  } catch (error) {
    console.error('Delete culture error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// ==================== INTERVENTIONS ====================
exports.getInterventions = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'SELECT * FROM interventions WHERE id_parcelle = $1 ORDER BY date DESC',
      [req.params.parcelleId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get interventions error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.createIntervention = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { type, description, date, produit_utilise, dose } = req.body;
    const result = await pool.query(
      `INSERT INTO interventions (type, description, date, produit_utilise, dose, id_parcelle)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [type, description, date, produit_utilise, dose, req.params.parcelleId]
    );
    res.status(201).json({ message: 'Intervention enregistrée.', intervention: result.rows[0] });
  } catch (error) {
    console.error('Create intervention error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.updateIntervention = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { type, description, date, produit_utilise, dose } = req.body;
    const result = await pool.query(
      `UPDATE interventions SET type = $1, description = $2, date = $3, 
       produit_utilise = $4, dose = $5 WHERE id = $6 AND id_parcelle = $7 RETURNING *`,
      [type, description, date, produit_utilise, dose, req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Intervention non trouvée.' });
    res.json({ message: 'Intervention mise à jour.', intervention: result.rows[0] });
  } catch (error) {
    console.error('Update intervention error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.deleteIntervention = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'DELETE FROM interventions WHERE id = $1 AND id_parcelle = $2 RETURNING id',
      [req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Intervention non trouvée.' });
    res.json({ message: 'Intervention supprimée.' });
  } catch (error) {
    console.error('Delete intervention error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// ==================== RECOLTES ====================
exports.getRecoltes = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'SELECT * FROM recoltes WHERE id_parcelle = $1 ORDER BY date_recolte DESC',
      [req.params.parcelleId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get recoltes error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.createRecolte = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { quantite_kg, date_recolte, qualite, prix_vente_unitaire } = req.body;
    const result = await pool.query(
      `INSERT INTO recoltes (quantite_kg, date_recolte, qualite, prix_vente_unitaire, id_parcelle)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [quantite_kg, date_recolte, qualite, prix_vente_unitaire, req.params.parcelleId]
    );
    res.status(201).json({ message: 'Récolte enregistrée.', recolte: result.rows[0] });
  } catch (error) {
    console.error('Create recolte error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.updateRecolte = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { quantite_kg, date_recolte, qualite, prix_vente_unitaire } = req.body;
    const result = await pool.query(
      `UPDATE recoltes SET quantite_kg = $1, date_recolte = $2, qualite = $3, 
       prix_vente_unitaire = $4 WHERE id = $5 AND id_parcelle = $6 RETURNING *`,
      [quantite_kg, date_recolte, qualite, prix_vente_unitaire, req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Récolte non trouvée.' });
    res.json({ message: 'Récolte mise à jour.', recolte: result.rows[0] });
  } catch (error) {
    console.error('Update recolte error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.deleteRecolte = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'DELETE FROM recoltes WHERE id = $1 AND id_parcelle = $2 RETURNING id',
      [req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Récolte non trouvée.' });
    res.json({ message: 'Récolte supprimée.' });
  } catch (error) {
    console.error('Delete recolte error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// ==================== DEPENSES ====================
exports.getDepenses = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'SELECT * FROM depenses WHERE id_parcelle = $1 ORDER BY date DESC',
      [req.params.parcelleId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get depenses error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.createDepense = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { categorie, description, montant, date } = req.body;
    const result = await pool.query(
      `INSERT INTO depenses (categorie, description, montant, date, id_parcelle)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [categorie, description, montant, date, req.params.parcelleId]
    );
    res.status(201).json({ message: 'Dépense enregistrée.', depense: result.rows[0] });
  } catch (error) {
    console.error('Create depense error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.updateDepense = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const { categorie, description, montant, date } = req.body;
    const result = await pool.query(
      `UPDATE depenses SET categorie = $1, description = $2, montant = $3, 
       date = $4 WHERE id = $5 AND id_parcelle = $6 RETURNING *`,
      [categorie, description, montant, date, req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Dépense non trouvée.' });
    res.json({ message: 'Dépense mise à jour.', depense: result.rows[0] });
  } catch (error) {
    console.error('Update depense error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.deleteDepense = async (req, res) => {
  try {
    if (!(await checkParcelleOwnership(req.params.parcelleId, req.user.id))) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    const result = await pool.query(
      'DELETE FROM depenses WHERE id = $1 AND id_parcelle = $2 RETURNING id',
      [req.params.id, req.params.parcelleId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Dépense non trouvée.' });
    res.json({ message: 'Dépense supprimée.' });
  } catch (error) {
    console.error('Delete depense error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

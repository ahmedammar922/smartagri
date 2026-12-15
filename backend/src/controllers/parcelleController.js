const pool = require('../config/database');

// GET - Toutes les parcelles de l'utilisateur
exports.getAll = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*,
        COALESCE(c.nb_cultures, 0)::int AS nb_cultures,
        COALESCE(c.nb_cultures_actives, 0)::int AS nb_cultures_actives,
        c.cultures_en_cours,
        COALESCE(r.total_revenus, 0)::float8 AS total_revenus,
        COALESCE(d.total_depenses, 0)::float8 AS total_depenses
      FROM parcelles p
      LEFT JOIN (
        SELECT id_parcelle,
          COUNT(*) AS nb_cultures,
          COUNT(*) FILTER (WHERE statut = 'en_cours') AS nb_cultures_actives,
          STRING_AGG(nom_culture, ', ' ORDER BY nom_culture) FILTER (WHERE statut = 'en_cours') AS cultures_en_cours
        FROM cultures GROUP BY id_parcelle
      ) c ON c.id_parcelle = p.id
      LEFT JOIN (
        SELECT id_parcelle, SUM(quantite_kg * COALESCE(prix_vente_unitaire, 0)) AS total_revenus
        FROM recoltes GROUP BY id_parcelle
      ) r ON r.id_parcelle = p.id
      LEFT JOIN (
        SELECT id_parcelle, SUM(montant) AS total_depenses
        FROM depenses GROUP BY id_parcelle
      ) d ON d.id_parcelle = p.id
      WHERE p.id_utilisateur = $1
      ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get parcelles error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Une parcelle par ID
exports.getById = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM parcelles WHERE id = $1 AND id_utilisateur = $2',
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get parcelle error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// POST - Créer une parcelle
exports.create = async (req, res) => {
  try {
    const { nom, surface_ha, latitude, longitude, type_sol, description } = req.body;
    const result = await pool.query(
      `INSERT INTO parcelles (nom, surface_ha, latitude, longitude, type_sol, description, id_utilisateur) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [nom, surface_ha, latitude, longitude, type_sol, description, req.user.id]
    );
    res.status(201).json({ message: 'Parcelle créée avec succès.', parcelle: result.rows[0] });
  } catch (error) {
    console.error('Create parcelle error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// PUT - Modifier une parcelle
exports.update = async (req, res) => {
  try {
    const { nom, surface_ha, latitude, longitude, type_sol, description } = req.body;
    const result = await pool.query(
      `UPDATE parcelles SET nom = $1, surface_ha = $2, latitude = $3, longitude = $4, 
       type_sol = $5, description = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND id_utilisateur = $8 RETURNING *`,
      [nom, surface_ha, latitude, longitude, type_sol, description, req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    res.json({ message: 'Parcelle mise à jour.', parcelle: result.rows[0] });
  } catch (error) {
    console.error('Update parcelle error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// DELETE - Supprimer une parcelle
exports.remove = async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM parcelles WHERE id = $1 AND id_utilisateur = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }
    res.json({ message: 'Parcelle supprimée avec succès.' });
  } catch (error) {
    console.error('Delete parcelle error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Rentabilité d'une parcelle
exports.getRentabilite = async (req, res) => {
  try {
    const parcelleCheck = await pool.query(
      'SELECT id FROM parcelles WHERE id = $1 AND id_utilisateur = $2',
      [req.params.id, req.user.id]
    );
    if (parcelleCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }

    const revenus = await pool.query(
      'SELECT COALESCE(SUM(quantite_kg * prix_vente_unitaire), 0) as total_revenus FROM recoltes WHERE id_parcelle = $1',
      [req.params.id]
    );
    const depenses = await pool.query(
      'SELECT COALESCE(SUM(montant), 0) as total_depenses FROM depenses WHERE id_parcelle = $1',
      [req.params.id]
    );

    const totalRevenus = parseFloat(revenus.rows[0].total_revenus);
    const totalDepenses = parseFloat(depenses.rows[0].total_depenses);
    const margeNette = totalRevenus - totalDepenses;

    res.json({
      id_parcelle: parseInt(req.params.id),
      total_revenus: totalRevenus,
      total_depenses: totalDepenses,
      marge_nette: margeNette
    });
  } catch (error) {
    console.error('Rentabilite error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

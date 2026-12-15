const pool = require('../config/database');

// GET - Statistiques du tableau de bord
exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Nombre de parcelles
    const parcelles = await pool.query(
      'SELECT COUNT(*) as total FROM parcelles WHERE id_utilisateur = $1',
      [userId]
    );

    // Nombre de cultures actives
    const culturesActives = await pool.query(
      `SELECT COUNT(*) as total FROM cultures c 
       JOIN parcelles p ON c.id_parcelle = p.id 
       WHERE p.id_utilisateur = $1 AND c.statut = 'en_cours'`,
      [userId]
    );

    // Récoltes ce mois
    const recoltesMonth = await pool.query(
      `SELECT COUNT(*) as total FROM recoltes r 
       JOIN parcelles p ON r.id_parcelle = p.id 
       WHERE p.id_utilisateur = $1 
       AND EXTRACT(MONTH FROM r.date_recolte) = EXTRACT(MONTH FROM CURRENT_DATE)
       AND EXTRACT(YEAR FROM r.date_recolte) = EXTRACT(YEAR FROM CURRENT_DATE)`,
      [userId]
    );

    // Rentabilité globale
    const revenus = await pool.query(
      `SELECT COALESCE(SUM(r.quantite_kg * r.prix_vente_unitaire), 0) as total 
       FROM recoltes r JOIN parcelles p ON r.id_parcelle = p.id 
       WHERE p.id_utilisateur = $1`,
      [userId]
    );

    const depenses = await pool.query(
      `SELECT COALESCE(SUM(d.montant), 0) as total 
       FROM depenses d JOIN parcelles p ON d.id_parcelle = p.id 
       WHERE p.id_utilisateur = $1`,
      [userId]
    );

    res.json({
      total_parcelles: parseInt(parcelles.rows[0].total),
      cultures_actives: parseInt(culturesActives.rows[0].total),
      recoltes_ce_mois: parseInt(recoltesMonth.rows[0].total),
      total_revenus: parseFloat(revenus.rows[0].total),
      total_depenses: parseFloat(depenses.rows[0].total),
      rentabilite_globale: parseFloat(revenus.rows[0].total) - parseFloat(depenses.rows[0].total)
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Évolution des récoltes (6 derniers mois)
exports.getRecoltesEvolution = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        TO_CHAR(r.date_recolte, 'YYYY-MM') as mois,
        SUM(r.quantite_kg)::float8 as total_kg,
        COALESCE(SUM(r.quantite_kg * r.prix_vente_unitaire), 0)::float8 as total_revenus
       FROM recoltes r 
       JOIN parcelles p ON r.id_parcelle = p.id
       WHERE p.id_utilisateur = $1 
       AND r.date_recolte >= CURRENT_DATE - INTERVAL '6 months'
       GROUP BY TO_CHAR(r.date_recolte, 'YYYY-MM')
       ORDER BY mois ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Recoltes evolution error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Répartition des dépenses par catégorie
exports.getDepensesRepartition = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.categorie, SUM(d.montant)::float8 as total
       FROM depenses d 
       JOIN parcelles p ON d.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       GROUP BY d.categorie
       ORDER BY total DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Depenses repartition error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Rentabilité par parcelle
exports.getRentabiliteParParcelle = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        p.id, p.nom,
        COALESCE(SUM(r.quantite_kg * r.prix_vente_unitaire), 0) as revenus,
        COALESCE((SELECT SUM(d.montant) FROM depenses d WHERE d.id_parcelle = p.id), 0) as depenses
       FROM parcelles p
       LEFT JOIN recoltes r ON r.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       GROUP BY p.id, p.nom
       ORDER BY p.nom`,
      [req.user.id]
    );

    const data = result.rows.map(row => ({
      ...row,
      revenus: parseFloat(row.revenus),
      depenses: parseFloat(row.depenses),
      marge_nette: parseFloat(row.revenus) - parseFloat(row.depenses)
    }));

    res.json(data);
  } catch (error) {
    console.error('Rentabilite par parcelle error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Activité récente
exports.getRecentActivity = async (req, res) => {
  try {
    const interventions = await pool.query(
      `SELECT 'intervention' as type, i.type as label, i.description, i.date, p.nom as parcelle
       FROM interventions i JOIN parcelles p ON i.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       ORDER BY i.date DESC LIMIT 5`,
      [req.user.id]
    );

    const recoltes = await pool.query(
      `SELECT 'recolte' as type, 'Récolte' as label, 
        CONCAT(r.quantite_kg, ' kg', CASE WHEN r.qualite IS NOT NULL THEN ' - ' || r.qualite ELSE '' END) as description, 
        r.date_recolte as date, p.nom as parcelle
       FROM recoltes r JOIN parcelles p ON r.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       ORDER BY r.date_recolte DESC LIMIT 5`,
      [req.user.id]
    );

    // Combiner et trier
    const activities = [...interventions.rows, ...recoltes.rows]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    res.json(activities);
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

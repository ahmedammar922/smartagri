const pool = require('../config/database');
const { csvRow, csvNumber } = require('../utils/csv');

const BOM = '\uFEFF'; // BOM UTF-8 pour Excel
const pad = (n) => String(n).padStart(2, '0');
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
// "2026-03-01" -> "01/03/2026" (sans passer par Date, pour éviter tout décalage de fuseau)
const dateFr = (value) => {
  if (!value) return '';
  const [y, m, d] = String(value).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

function sendCsv(res, filename, lines) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename=${filename}-${today()}.csv`);
  res.send(BOM + lines.join('\n') + '\n');
}

// GET - Export rentabilité en CSV
exports.exportCSV = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        p.nom AS parcelle,
        p.surface_ha,
        p.type_sol,
        COALESCE((SELECT SUM(r.quantite_kg * COALESCE(r.prix_vente_unitaire, 0)) FROM recoltes r WHERE r.id_parcelle = p.id), 0) AS revenus,
        COALESCE((SELECT SUM(d.montant) FROM depenses d WHERE d.id_parcelle = p.id), 0) AS depenses
       FROM parcelles p
       WHERE p.id_utilisateur = $1
       ORDER BY p.nom`,
      [req.user.id]
    );

    const lines = [
      csvRow(['Parcelle', 'Surface (ha)', 'Type de sol', 'Revenus (TND)', 'Dépenses (TND)', 'Marge nette (TND)']),
    ];
    let totalRevenus = 0;
    let totalDepenses = 0;
    for (const row of result.rows) {
      const revenus = parseFloat(row.revenus);
      const depenses = parseFloat(row.depenses);
      totalRevenus += revenus;
      totalDepenses += depenses;
      lines.push(csvRow([
        row.parcelle,
        csvNumber(row.surface_ha),
        row.type_sol || '',
        csvNumber(revenus),
        csvNumber(depenses),
        csvNumber(revenus - depenses),
      ]));
    }
    lines.push(csvRow([
      'TOTAL', '', '', csvNumber(totalRevenus), csvNumber(totalDepenses), csvNumber(totalRevenus - totalDepenses),
    ]));

    sendCsv(res, 'smartagri-rentabilite', lines);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ message: "Erreur lors de l'export." });
  }
};

// GET - Export détaillé des interventions en CSV
exports.exportInterventionsCSV = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.nom AS parcelle, i.type, i.description, i.date, i.produit_utilise, i.dose
       FROM interventions i
       JOIN parcelles p ON i.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       ORDER BY i.date DESC`,
      [req.user.id]
    );

    const lines = [csvRow(['Parcelle', 'Type', 'Description', 'Date', 'Produit utilisé', 'Dose'])];
    for (const row of result.rows) {
      lines.push(csvRow([
        row.parcelle,
        row.type,
        row.description || '',
        dateFr(row.date),
        row.produit_utilise || '',
        row.dose === null ? '' : String(row.dose).replace('.', ','),
      ]));
    }

    sendCsv(res, 'smartagri-interventions', lines);
  } catch (error) {
    console.error('Export interventions CSV error:', error);
    res.status(500).json({ message: "Erreur lors de l'export." });
  }
};

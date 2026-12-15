const { pool, resetDb } = require('./helpers');
const { initSQL } = require('../src/database/init');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Mise à jour du schéma (npm run db:init)', () => {
  test("convertit l'ancienne dose texte en nombre sans perdre l'unité", async () => {
    // Schéma d'une version précédente : dose en texte
    await pool.query('ALTER TABLE interventions ALTER COLUMN dose TYPE VARCHAR(50)');
    try {
      const user = await pool.query(
        "INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES ('Ancien compte', 'ancien@test.tn', 'x') RETURNING id"
      );
      const parcelle = await pool.query(
        "INSERT INTO parcelles (nom, surface_ha, id_utilisateur) VALUES ('Parcelle', 1, $1) RETURNING id",
        [user.rows[0].id]
      );
      await pool.query(
        `INSERT INTO interventions (type, date, description, dose, id_parcelle) VALUES
           ('Arrosage', '2026-12-01', NULL, '2,5', $1),
           ('Traitement phytosanitaire', '2026-12-02', 'Cuivre', '2 L/ha', $1),
           ('Fertilisation', '2026-12-03', NULL, 'selon besoin', $1),
           ('Taille', '2026-12-04', NULL, NULL, $1)`,
        [parcelle.rows[0].id]
      );

      await pool.query(initSQL);
      await pool.query(initSQL); // relancer db:init ne change plus rien

      const { rows } = await pool.query('SELECT type, description, dose FROM interventions ORDER BY date');
      expect(rows).toEqual([
        { type: 'Arrosage', description: null, dose: 2.5 },
        { type: 'Traitement phytosanitaire', description: 'Cuivre — Dose : 2 L/ha', dose: 2 },
        { type: 'Fertilisation', description: 'Dose : selon besoin', dose: null },
        { type: 'Taille', description: null, dose: null },
      ]);
    } finally {
      // Les autres tests utilisent le schéma courant (dose FLOAT).
      await pool.query('ALTER TABLE interventions ALTER COLUMN dose TYPE FLOAT USING NULL::float');
    }
  });
});

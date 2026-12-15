const { pool, resetDb, createUser, as, createParcelle, localDate } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Tableau de bord (F09)', () => {
  test('statistiques, graphiques et activité récente', async () => {
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    const api = as(user.token);
    const today = localDate();

    await api.post(`/api/parcelles/${parcelle.id}/cultures`, { nom_culture: 'Olivier', statut: 'en_cours' });
    await api.post(`/api/parcelles/${parcelle.id}/recoltes`, {
      quantite_kg: '200',
      date_recolte: today,
      qualite: 'Bonne',
      prix_vente_unitaire: '3',
    });
    await api.post(`/api/parcelles/${parcelle.id}/depenses`, { categorie: "Main d'œuvre", montant: '100', date: today });
    await api.post(`/api/parcelles/${parcelle.id}/interventions`, { type: 'Labour', date: today });

    const stats = await api.get('/api/dashboard/stats');
    expect(stats.body).toMatchObject({
      total_parcelles: 1,
      cultures_actives: 1,
      recoltes_ce_mois: 1,
      total_revenus: 600,
      total_depenses: 100,
      rentabilite_globale: 500,
    });

    const evolution = await api.get('/api/dashboard/recoltes-evolution');
    expect(evolution.body).toHaveLength(1);
    expect(parseFloat(evolution.body[0].total_kg)).toBe(200);

    const repartition = await api.get('/api/dashboard/depenses-repartition');
    expect(repartition.body[0].categorie).toBe("Main d'œuvre");

    const rentabilite = await api.get('/api/dashboard/rentabilite-parcelles');
    expect(rentabilite.body[0]).toMatchObject({ revenus: 600, depenses: 100, marge_nette: 500 });

    const activity = await api.get('/api/dashboard/recent-activity');
    expect(activity.body.map((a) => a.description)).toContain('200.00 kg - Bonne');
    expect(activity.body.map((a) => a.label)).toContain('Labour');
  });
});

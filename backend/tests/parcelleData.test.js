const { pool, resetDb, createUser, as, createParcelle } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

async function setup() {
  const user = await createUser();
  const parcelle = await createParcelle(user.token);
  return { api: as(user.token), base: `/api/parcelles/${parcelle.id}` };
}

describe('Cultures (F03)', () => {
  test('ajoute une culture sans dates : les champs vides deviennent NULL', async () => {
    const { api, base } = await setup();
    const res = await api.post(`${base}/cultures`, {
      nom_culture: 'Tomate',
      date_semis: '',
      date_recolte_prevue: '',
      statut: 'en_cours',
      notes: '',
    });
    expect(res.status).toBe(201);
    expect(res.body.culture).toMatchObject({ nom_culture: 'Tomate', date_semis: null, date_recolte_prevue: null });
  });

  test('renvoie les dates telles que saisies (AAAA-MM-JJ, sans décalage de fuseau)', async () => {
    const { api, base } = await setup();
    const created = await api.post(`${base}/cultures`, {
      nom_culture: 'Orge',
      date_semis: '2026-03-01',
      date_recolte_prevue: '2026-06-15',
    });
    expect(created.status).toBe(201);
    expect(created.body.culture).toMatchObject({ date_semis: '2026-03-01', date_recolte_prevue: '2026-06-15' });

    const list = await api.get(`${base}/cultures`);
    expect(list.body[0]).toMatchObject({ date_semis: '2026-03-01', date_recolte_prevue: '2026-06-15' });
  });

  test('refuse une récolte prévue avant le semis', async () => {
    const { api, base } = await setup();
    const res = await api.post(`${base}/cultures`, {
      nom_culture: 'Blé',
      date_semis: '2026-11-10',
      date_recolte_prevue: '2026-10-01',
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('La date de récolte prévue doit être postérieure à la date de semis.');
  });

  test('refuse un statut inconnu', async () => {
    const { api, base } = await setup();
    const res = await api.post(`${base}/cultures`, { nom_culture: 'Blé', statut: 'perdu' });
    expect(res.status).toBe(400);
  });

  test("garde le statut quand la modification ne l'indique pas", async () => {
    const { api, base } = await setup();
    const created = await api.post(`${base}/cultures`, { nom_culture: 'Orge', statut: 'termine' });
    const res = await api.put(`${base}/cultures/${created.body.culture.id}`, { nom_culture: 'Orge d’hiver' });
    expect(res.status).toBe(200);
    expect(res.body.culture).toMatchObject({ nom_culture: 'Orge d’hiver', statut: 'termine' });
  });
});

describe('Interventions (F04)', () => {
  test('enregistre, modifie et supprime une intervention', async () => {
    const { api, base } = await setup();
    const created = await api.post(`${base}/interventions`, {
      type: 'Traitement phytosanitaire',
      date: '2026-12-02',
      description: "Contre la mouche de l'olive",
      produit_utilise: 'Cuivre',
      dose: '2.5',
    });
    expect(created.status).toBe(201);
    // dose : float (diagramme UML du CDC)
    expect(created.body.intervention.dose).toBe(2.5);

    const id = created.body.intervention.id;
    const updated = await api.put(`${base}/interventions/${id}`, { type: 'Taille', date: '2026-12-03' });
    expect(updated.status).toBe(200);
    expect(updated.body.intervention).toMatchObject({ type: 'Taille', produit_utilise: null });

    expect((await api.delete(`${base}/interventions/${id}`)).status).toBe(200);
    expect((await api.get(`${base}/interventions`)).body).toEqual([]);
  });

  test.each([
    [{ type: 'Vol', date: '2026-12-01' }, "Type d'intervention inconnu."],
    [{ type: 'Arrosage', date: '2026-02-30' }, 'La date est invalide.'],
    [{ type: 'Arrosage' }, 'La date est requise.'],
    [{ type: 'Arrosage', date: '2026-12-01', dose: '2 L/ha' }, 'La dose doit être un nombre positif.'],
    [{ type: 'Arrosage', date: '2026-12-01', dose: '0' }, 'La dose doit être un nombre positif.'],
  ])('refuse des données invalides (cas %#)', async (payload, message) => {
    const { api, base } = await setup();
    const res = await api.post(`${base}/interventions`, payload);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });
});

describe('Récoltes, dépenses et rentabilité (F05, F06, F07)', () => {
  test('calcule la marge nette : revenus des récoltes moins dépenses', async () => {
    const { api, base } = await setup();
    await api.post(`${base}/recoltes`, {
      quantite_kg: '100',
      date_recolte: '2026-11-15',
      qualite: 'Bonne',
      prix_vente_unitaire: '2.5',
    });
    // Récolte sans prix de vente : acceptée, sans revenu
    const sansPrix = await api.post(`${base}/recoltes`, {
      quantite_kg: '50',
      date_recolte: '2026-11-16',
      qualite: 'Moyenne',
      prix_vente_unitaire: '',
    });
    expect(sansPrix.status).toBe(201);
    expect(sansPrix.body.recolte.prix_vente_unitaire).toBeNull();

    await api.post(`${base}/depenses`, { categorie: "Main d'œuvre", montant: '80', date: '2026-11-10' });
    await api.post(`${base}/depenses`, { categorie: 'Intrants', montant: '20', date: '2026-11-11', description: '' });

    const res = await api.get(`${base}/rentabilite`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total_revenus: 250, total_depenses: 100, marge_nette: 150 });
  });

  test.each([
    [{ categorie: 'Loisirs', montant: '10', date: '2026-11-10' }, 'Catégorie de dépense inconnue.'],
    [{ categorie: 'Intrants', montant: '0', date: '2026-11-10' }, 'Le montant doit être un nombre positif.'],
  ])('refuse une dépense invalide (cas %#)', async (payload, message) => {
    const { api, base } = await setup();
    const res = await api.post(`${base}/depenses`, payload);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  test('refuse une récolte de quantité nulle ou de qualité inconnue', async () => {
    const { api, base } = await setup();
    const zero = await api.post(`${base}/recoltes`, { quantite_kg: '0', date_recolte: '2026-11-15' });
    expect(zero.status).toBe(400);
    const qualite = await api.post(`${base}/recoltes`, { quantite_kg: '5', date_recolte: '2026-11-15', qualite: 'Superbe' });
    expect(qualite.status).toBe(400);
  });
});

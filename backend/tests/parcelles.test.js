const { pool, resetDb, createUser, as, createParcelle, PARCELLE } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Gestion des parcelles (F02)', () => {
  test('crée une parcelle sans coordonnées GPS : les champs vides deviennent NULL', async () => {
    const user = await createUser();
    const res = await as(user.token).post('/api/parcelles', {
      nom: 'Jardin',
      surface_ha: '1.2',
      latitude: '',
      longitude: '',
      type_sol: '',
      description: '',
    });
    expect(res.status).toBe(201);
    expect(res.body.parcelle).toMatchObject({ nom: 'Jardin', latitude: null, longitude: null, type_sol: null });
  });

  test.each([
    [{ surface_ha: '' }, 'La surface est requise.'],
    [{ surface_ha: '-3' }, 'La surface doit être un nombre positif.'],
    [{ nom: '' }, 'Le nom de la parcelle est requis.'],
    [{ longitude: '' }, 'Renseignez la latitude et la longitude ensemble.'],
    [{ latitude: '123' }, 'La latitude doit être comprise entre -90 et 90.'],
  ])('refuse des données invalides (cas %#)', async (overrides, message) => {
    const user = await createUser();
    const res = await as(user.token).post('/api/parcelles', { ...PARCELLE, ...overrides });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  test('retire les balises HTML des champs texte (protection XSS)', async () => {
    const user = await createUser();
    const parcelle = await createParcelle(user.token, {
      nom: '<b>Verger</b>',
      description: '<script>alert(1)</script>Terre riche',
    });
    expect(parcelle.nom).toBe('Verger');
    expect(parcelle.description).toBe('alert(1)Terre riche');
  });

  test('liste les parcelles avec cultures en cours, revenus et dépenses', async () => {
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    const api = as(user.token);
    await api.post(`/api/parcelles/${parcelle.id}/cultures`, { nom_culture: 'Olivier', statut: 'en_cours' });
    await api.post(`/api/parcelles/${parcelle.id}/cultures`, { nom_culture: 'Blé', statut: 'termine' });
    await api.post(`/api/parcelles/${parcelle.id}/recoltes`, {
      quantite_kg: '100',
      date_recolte: '2026-11-20',
      prix_vente_unitaire: '2.5',
    });
    await api.post(`/api/parcelles/${parcelle.id}/depenses`, { categorie: 'Intrants', montant: '40', date: '2026-11-01' });

    const res = await api.get('/api/parcelles');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      nom: 'Oliveraie Nord',
      nb_cultures: 2,
      nb_cultures_actives: 1,
      cultures_en_cours: 'Olivier',
      total_revenus: 250,
      total_depenses: 40,
    });
  });

  test('modifie puis supprime une parcelle, avec ses données en cascade', async () => {
    const user = await createUser();
    const api = as(user.token);
    const parcelle = await createParcelle(user.token);
    await api.post(`/api/parcelles/${parcelle.id}/interventions`, { type: 'Arrosage', date: '2026-12-01' });

    const updated = await api.put(`/api/parcelles/${parcelle.id}`, { ...PARCELLE, nom: 'Oliveraie Sud', surface_ha: '4' });
    expect(updated.status).toBe(200);
    expect(updated.body.parcelle.nom).toBe('Oliveraie Sud');

    const removed = await api.delete(`/api/parcelles/${parcelle.id}`);
    expect(removed.status).toBe(200);
    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM interventions');
    expect(rows[0].n).toBe(0);
  });

  test('refuse un identifiant non numérique (400 au lieu de 500)', async () => {
    const user = await createUser();
    const res = await as(user.token).get('/api/parcelles/abc');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Identifiant invalide.');
  });
});

describe('Isolation des données (§4.2)', () => {
  test("un agriculteur ne voit ni ne modifie les parcelles d'un autre", async () => {
    const owner = await createUser();
    const other = await createUser();
    const parcelle = await createParcelle(owner.token);
    const api = as(other.token);

    expect((await api.get('/api/parcelles')).body).toEqual([]);
    expect((await api.get(`/api/parcelles/${parcelle.id}`)).status).toBe(404);
    expect((await api.put(`/api/parcelles/${parcelle.id}`, PARCELLE)).status).toBe(404);
    expect((await api.delete(`/api/parcelles/${parcelle.id}`)).status).toBe(404);
    expect((await api.get(`/api/parcelles/${parcelle.id}/rentabilite`)).status).toBe(404);
    expect((await api.post(`/api/parcelles/${parcelle.id}/cultures`, { nom_culture: 'Blé' })).status).toBe(404);
    expect((await api.get(`/api/meteo/${parcelle.id}/current`)).status).toBe(404);

    const { rows } = await pool.query('SELECT nom FROM parcelles WHERE id = $1', [parcelle.id]);
    expect(rows[0].nom).toBe('Oliveraie Nord');
  });
});

const { pool, resetDb, createUser, as, createParcelle } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

const csvLines = (text) => text.replace(/^﻿/, '').trim().split('\n');

describe('Export CSV (rapport de rentabilité)', () => {
  test('échappe les valeurs, utilise la virgule décimale et ajoute un total', async () => {
    const user = await createUser();
    const parcelle = await createParcelle(user.token, { nom: 'Parcelle; "Sud"' });
    await as(user.token).post(`/api/parcelles/${parcelle.id}/depenses`, {
      categorie: 'Intrants',
      montant: '150.5',
      date: '2026-11-02',
    });

    const res = await as(user.token).get('/api/export/rentabilite-csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(csvLines(res.text)).toEqual([
      'Parcelle;Surface (ha);Type de sol;Revenus (TND);Dépenses (TND);Marge nette (TND)',
      '"Parcelle; ""Sud""";3,50;Calcaire;0,00;150,50;-150,50',
      'TOTAL;;;0,00;150,50;-150,50',
    ]);
  });

  test("neutralise les formules Excel dans l'export des interventions", async () => {
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    await as(user.token).post(`/api/parcelles/${parcelle.id}/interventions`, {
      type: 'Arrosage',
      date: '2026-12-01',
      description: '=HYPERLINK("http://exemple.com")',
    });

    const res = await as(user.token).get('/api/export/interventions-csv');
    const [, line] = csvLines(res.text);
    expect(line).toBe('Oliveraie Nord;Arrosage;"\'=HYPERLINK(""http://exemple.com"")";01/12/2026;;');
  });

  test('exporte la dose avec la virgule décimale', async () => {
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    await as(user.token).post(`/api/parcelles/${parcelle.id}/interventions`, {
      type: 'Traitement phytosanitaire',
      date: '2026-12-02',
      produit_utilise: 'Cuivre',
      dose: '2.5',
    });

    const res = await as(user.token).get('/api/export/interventions-csv');
    expect(csvLines(res.text)[1]).toBe('Oliveraie Nord;Traitement phytosanitaire;;02/12/2026;Cuivre;2,5');
  });
});

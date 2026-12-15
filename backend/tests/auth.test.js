const bcrypt = require('bcryptjs');
const { app, pool, request, resetDb, createUser, as } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Inscription (F01)', () => {
  test('crée un compte avec un mot de passe hashé par bcrypt', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ nom: 'Edam Abid', email: 'edam@test.tn', mot_de_passe: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({ nom: 'Edam Abid', email: 'edam@test.tn', role: 'agriculteur' });
    expect(res.body.user.mot_de_passe).toBeUndefined();

    const { rows } = await pool.query('SELECT mot_de_passe FROM utilisateurs WHERE email = $1', ['edam@test.tn']);
    expect(rows[0].mot_de_passe).not.toBe('secret123');
    expect(await bcrypt.compare('secret123', rows[0].mot_de_passe)).toBe(true);
  });

  test.each([
    [{ nom: 'A', email: 'pas-un-email', mot_de_passe: 'secret123' }, 'Email invalide.'],
    [{ nom: 'A', email: 'a@test.tn', mot_de_passe: '123' }, 'Le mot de passe doit contenir entre 6 et 128 caractères.'],
    [{ nom: '   ', email: 'a@test.tn', mot_de_passe: 'secret123' }, 'Le nom est requis.'],
    [{ email: 'a@test.tn', mot_de_passe: 'secret123' }, 'Le nom est requis.'],
  ])('refuse des données invalides (cas %#)', async (payload, message) => {
    const res = await request(app).post('/api/auth/register').send(payload);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  test('refuse un email déjà utilisé, même avec une autre casse', async () => {
    await createUser({ email: 'ahmed@test.tn' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ nom: 'Autre', email: 'AHMED@test.tn', mot_de_passe: 'secret123' });
    expect(res.status).toBe(409);
  });
});

describe('Connexion (F01)', () => {
  test('connecte avec les bons identifiants (email insensible à la casse)', async () => {
    const user = await createUser({ email: 'farah@test.tn' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'Farah@Test.tn', mot_de_passe: user.motDePasse });
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
    expect(res.body.token).toBeTruthy();
  });

  test('refuse un mauvais mot de passe', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/auth/login').send({ email: user.email, mot_de_passe: 'mauvais' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Email ou mot de passe incorrect.');
  });

  test('refuse une requête incomplète', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@test.tn' });
    expect(res.status).toBe(400);
  });

  test('refuse un JSON mal formé avec un code 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });
});

describe('Routes protégées', () => {
  test("refuse l'accès sans token", async () => {
    const res = await request(app).get('/api/parcelles');
    expect(res.status).toBe(401);
  });

  test("refuse le token d'un compte supprimé", async () => {
    const user = await createUser();
    await pool.query('DELETE FROM utilisateurs WHERE id = $1', [user.id]);
    const res = await as(user.token).get('/api/parcelles');
    expect(res.status).toBe(401);
  });
});

describe('Profil', () => {
  test("modifie le nom et l'email", async () => {
    const user = await createUser();
    const res = await as(user.token).put('/api/auth/profile', { nom: 'Nouveau Nom', email: 'nouveau@test.tn' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ nom: 'Nouveau Nom', email: 'nouveau@test.tn' });
  });

  test('garde la valeur actuelle quand un champ est laissé vide', async () => {
    const user = await createUser({ nom: 'Nom Initial' });
    const res = await as(user.token).put('/api/auth/profile', { nom: '', email: user.email });
    expect(res.status).toBe(200);
    expect(res.body.user.nom).toBe('Nom Initial');
  });

  test('refuse un email déjà pris par un autre compte (409)', async () => {
    const first = await createUser({ email: 'pris@test.tn' });
    const second = await createUser();
    const res = await as(second.token).put('/api/auth/profile', { email: first.email });
    expect(res.status).toBe(409);
  });

  test('refuse un email invalide', async () => {
    const user = await createUser();
    const res = await as(user.token).put('/api/auth/profile', { email: 'invalide' });
    expect(res.status).toBe(400);
  });
});

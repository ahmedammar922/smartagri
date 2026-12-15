const { app, pool, request, resetDb, createUser, as, createParcelle } = require('./helpers');
const { ensureAdmin } = require('../src/database/admin');

beforeEach(resetDb);
afterAll(() => pool.end());

async function createAdmin() {
  await ensureAdmin(pool, { email: 'admin@test.tn', password: 'admin123', nom: 'Admin' });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.tn', mot_de_passe: 'admin123' });
  return { ...res.body.user, token: res.body.token };
}

describe('Administration (§3)', () => {
  test("un agriculteur n'a pas accès à l'administration", async () => {
    const user = await createUser();
    expect((await as(user.token).get('/api/admin/users')).status).toBe(403);
  });

  test("liste les utilisateurs avec date d'inscription et nombre de parcelles", async () => {
    const admin = await createAdmin();
    const user = await createUser();
    await createParcelle(user.token);
    await createParcelle(user.token, { nom: 'Palmeraie' });

    const res = await as(admin.token).get('/api/admin/users');
    expect(res.status).toBe(200);
    const row = res.body.find((u) => u.id === user.id);
    expect(row).toMatchObject({ email: user.email, role: 'agriculteur', nb_parcelles: 2 });
    expect(row.date_inscription).toBeTruthy();
  });

  test('donne les statistiques globales', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    await createParcelle(user.token);
    const res = await as(admin.token).get('/api/admin/stats');
    expect(res.body).toEqual({ total_utilisateurs: 2, total_parcelles: 1, total_cultures: 0, total_interventions: 0 });
  });

  test('refuse le rôle « visiteur » : un visiteur est un utilisateur non connecté', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const res = await as(admin.token).put(`/api/admin/users/${user.id}/role`, { role: 'visiteur' });
    expect(res.status).toBe(400);
  });

  test('interdit de modifier son propre rôle', async () => {
    const admin = await createAdmin();
    const res = await as(admin.token).put(`/api/admin/users/${admin.id}/role`, { role: 'agriculteur' });
    expect(res.status).toBe(400);
  });

  test('un changement de rôle est appliqué sans reconnexion', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    expect((await as(user.token).get('/api/admin/stats')).status).toBe(403);

    const res = await as(admin.token).put(`/api/admin/users/${user.id}/role`, { role: 'admin' });
    expect(res.status).toBe(200);
    expect((await as(user.token).get('/api/admin/stats')).status).toBe(200);
  });

  test('supprime un utilisateur et ses données', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    await createParcelle(user.token);
    expect((await as(admin.token).delete(`/api/admin/users/${user.id}`)).status).toBe(200);
    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM parcelles');
    expect(rows[0].n).toBe(0);
  });

  test('ensureAdmin promeut un compte existant sans changer son mot de passe', async () => {
    const user = await createUser({ email: 'futur.admin@test.tn' });
    const result = await ensureAdmin(pool, { email: 'FUTUR.ADMIN@test.tn', password: 'autre-mdp' });
    expect(result).toBe('promoted');
    const login = await request(app).post('/api/auth/login').send({ email: user.email, mot_de_passe: user.motDePasse });
    expect(login.body.user.role).toBe('admin');
  });
});

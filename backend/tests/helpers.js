const request = require('supertest');
const app = require('../src/server');
const pool = require('../src/config/database');

const TABLES = 'alertes_meteo, meteo_cache, depenses, recoltes, interventions, cultures, parcelles, utilisateurs';

async function resetDb() {
  await pool.query(`TRUNCATE ${TABLES} RESTART IDENTITY CASCADE`);
}

let userCounter = 0;
async function createUser(overrides = {}) {
  userCounter += 1;
  const data = {
    nom: `Agriculteur ${userCounter}`,
    email: `agri${userCounter}@test.tn`,
    mot_de_passe: 'motdepasse1',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(data);
  if (res.status !== 201) throw new Error(`Inscription impossible : ${res.status} ${JSON.stringify(res.body)}`);
  return { ...res.body.user, token: res.body.token, motDePasse: data.mot_de_passe };
}

// Requêtes authentifiées : as(token).get('/api/...')
function as(token) {
  const withAuth = (req) => req.set('Authorization', `Bearer ${token}`);
  return {
    get: (url) => withAuth(request(app).get(url)),
    post: (url, body) => withAuth(request(app).post(url)).send(body),
    put: (url, body) => withAuth(request(app).put(url)).send(body),
    delete: (url) => withAuth(request(app).delete(url)),
  };
}

// Valeurs envoyées comme par le formulaire (chaînes de caractères)
const PARCELLE = {
  nom: 'Oliveraie Nord',
  surface_ha: '3.5',
  latitude: '34.7406',
  longitude: '10.76',
  type_sol: 'Calcaire',
  description: '',
};

async function createParcelle(token, overrides = {}) {
  const res = await as(token).post('/api/parcelles', { ...PARCELLE, ...overrides });
  if (res.status !== 201) throw new Error(`Création de parcelle impossible : ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.parcelle;
}

// Date du jour au format AAAA-MM-JJ (heure locale)
function localDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

module.exports = { app, pool, request, resetDb, createUser, as, createParcelle, PARCELLE, localDate };

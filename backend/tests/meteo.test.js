jest.mock('axios');
const axios = require('axios');
const { pool, resetDb, createUser, as, createParcelle } = require('./helpers');

const nowSeconds = () => Math.floor(Date.now() / 1000);

const currentResponse = (main = 'Clouds', temp = 20) => ({
  data: {
    main: { temp, feels_like: temp - 1, humidity: 60, pressure: 1015 },
    wind: { speed: 3 },
    weather: [{ main, description: 'nuageux', icon: '03d' }],
    timezone: 3600,
  },
});

const forecastItem = (hours, { temp = 15, main = 'Clouds', pop = 0, rain } = {}) => ({
  dt: nowSeconds() + hours * 3600,
  main: { temp, temp_min: temp, temp_max: temp, humidity: 70 },
  weather: [{ main, description: main === 'Rain' ? 'pluie modérée' : 'nuageux', icon: '10d' }],
  pop,
  ...(rain ? { rain: { '3h': rain } } : {}),
});

const forecastResponse = (items) => ({ data: { city: { timezone: 3600 }, list: items } });

function mockOpenWeather({
  current = currentResponse(),
  forecast = forecastResponse([forecastItem(3), forecastItem(6)]),
} = {}) {
  axios.get.mockImplementation((url) => Promise.resolve(url.endsWith('/weather') ? current : forecast));
}

beforeEach(async () => {
  await resetDb();
  axios.get.mockReset();
});
afterAll(() => pool.end());

describe('Météo et alertes par parcelle (F08)', () => {
  test("l'alerte pluie vient des prévisions, même après consultation de la météo actuelle", async () => {
    mockOpenWeather({
      forecast: forecastResponse([forecastItem(3), forecastItem(9, { main: 'Rain', pop: 0.85, rain: 4 })]),
    });
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    const api = as(user.token);

    // 1. La fiche de la parcelle affiche la météo actuelle (mise en cache)
    expect((await api.get(`/api/meteo/${parcelle.id}/current`)).status).toBe(200);
    // 2. Le tableau de bord calcule les alertes : le cache ne doit pas masquer la pluie
    const res = await api.get('/api/meteo/alerts/all');
    expect(res.status).toBe(200);
    expect(res.body.alerts.map((a) => a.type)).toEqual(['pluie']);
    expect(res.body.alerts[0].message).toContain('Pluie prévue sur "Oliveraie Nord"');
  });

  test('met les réponses en cache : un seul appel OpenWeatherMap par type', async () => {
    mockOpenWeather();
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    const api = as(user.token);

    await api.get(`/api/meteo/${parcelle.id}/current`);
    await api.get(`/api/meteo/${parcelle.id}/current`);
    await api.get(`/api/meteo/${parcelle.id}/forecast`);
    await api.get('/api/meteo/alerts/all');

    expect(axios.get).toHaveBeenCalledTimes(2);
  });

  test('enregistre chaque alerte une seule fois en base', async () => {
    mockOpenWeather({ forecast: forecastResponse([forecastItem(6, { temp: -2 })]) });
    const user = await createUser();
    await createParcelle(user.token);
    const api = as(user.token);

    await api.get('/api/meteo/alerts/all');
    await api.get('/api/meteo/alerts/all');

    const history = await api.get('/api/meteo/alerts/history');
    expect(history.body).toHaveLength(1);
    expect(history.body[0]).toMatchObject({ type_alerte: 'gel', niveau: 'danger', parcelle_nom: 'Oliveraie Nord' });
  });

  test("alertes et prévisions journalières d'une parcelle", async () => {
    mockOpenWeather({
      current: currentResponse('Clear', 37),
      forecast: forecastResponse([
        forecastItem(3, { temp: 30 }),
        forecastItem(6, { temp: 33, main: 'Rain', pop: 0.4 }),
      ]),
    });
    const user = await createUser();
    const parcelle = await createParcelle(user.token);
    const api = as(user.token);

    const alerts = await api.get(`/api/meteo/${parcelle.id}/alerts`);
    expect(alerts.body.alerts).toEqual([expect.objectContaining({ type: 'chaleur', source: 'actuel' })]);

    const forecast = await api.get(`/api/meteo/${parcelle.id}/forecast`);
    expect(forecast.status).toBe(200);
    expect(forecast.body.forecasts[0]).toEqual(
      expect.objectContaining({
        date: expect.any(String),
        temp_min: expect.any(Number),
        temp_max: expect.any(Number),
        pop: expect.any(Number),
      })
    );
  });

  test('répond 400 pour une parcelle sans GPS et 503 sans clé API', async () => {
    const user = await createUser();
    const api = as(user.token);
    const sansGps = await createParcelle(user.token, { latitude: '', longitude: '' });
    expect((await api.get(`/api/meteo/${sansGps.id}/current`)).status).toBe(400);

    const parcelle = await createParcelle(user.token, { nom: 'Avec GPS' });
    const savedKey = process.env.OPENWEATHER_API_KEY;
    process.env.OPENWEATHER_API_KEY = '';
    try {
      const res = await api.get(`/api/meteo/${parcelle.id}/forecast`);
      expect(res.status).toBe(503);
      expect(res.body.message).toMatch(/Clé API OpenWeatherMap non configurée/);
    } finally {
      process.env.OPENWEATHER_API_KEY = savedKey;
    }
    expect(axios.get).not.toHaveBeenCalled();
  });
});

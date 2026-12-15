const { analyserMeteo, trierAlertes } = require('../src/utils/meteoAlerts');

// Lundi 14 décembre 2026, 12:00 UTC ; parcelle à UTC+1 (Tunisie)
const NOW = Date.UTC(2026, 11, 14, 12, 0, 0);
const at = (hours) => NOW / 1000 + hours * 3600;
const item = (hours, values = {}) => ({
  dt: at(hours),
  temp_min: 15,
  temp_max: 18,
  weather_main: 'Clear',
  pop: 0,
  rain_3h: 0,
  ...values,
});
const parcelle = { id: 7, nom: 'Oliveraie' };
const forecast = (items) => ({ timezone: 3600, items });
const analyse = (items, current = null) => analyserMeteo({ parcelle, current, forecast: forecast(items), now: NOW });

describe('Alertes météo calculées à partir des prévisions (F08)', () => {
  test('alerte gel quand les prévisions descendent à 2 °C ou moins', () => {
    const alerts = analyse([item(3), item(18, { temp_min: -1.4 }), item(21, { temp_min: 0.5 })]);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      type: 'gel',
      severity: 'danger',
      temperature: -1.4,
      source: 'prevision',
      parcelle_id: 7,
    });
    expect(alerts[0].date_prevue).toBe(new Date(at(18) * 1000).toISOString());
    // 06:00 UTC le 15/12 = 07:00 à l'heure locale de la parcelle
    expect(alerts[0].message).toContain('Risque de gel sur "Oliveraie"');
    expect(alerts[0].message).toContain('mardi 15 décembre');
    expect(alerts[0].message).toContain('07:00');
    expect(alerts[0].message).toContain('-1,4 °C');
  });

  test('forte chaleur entre 35 et 40 °C (vigilance)', () => {
    const alerts = analyse([item(6, { temp_max: 36.2 })]);
    expect(alerts).toEqual([expect.objectContaining({ type: 'chaleur', severity: 'warning', temperature: 36.2 })]);
  });

  test('canicule à partir de 40 °C (danger), sans alerte chaleur en double', () => {
    const alerts = analyse([item(6, { temp_max: 38 }), item(30, { temp_max: 42 })]);
    expect(alerts.map((a) => a.type)).toEqual(['canicule']);
    expect(alerts[0].severity).toBe('danger');
  });

  test('pluie prévue quand la probabilité atteint 60 %', () => {
    const alerts = analyse([
      item(3, { weather_main: 'Rain', pop: 0.4 }),
      item(9, { weather_main: 'Rain', pop: 0.8 }),
    ]);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      type: 'pluie',
      severity: 'info',
      date_prevue: new Date(at(9) * 1000).toISOString(),
    });
    expect(alerts[0].message).toContain('probabilité 80 %');
  });

  test("pas d'alerte quand la pluie est peu probable", () => {
    expect(analyse([item(3, { weather_main: 'Rain', pop: 0.3 })])).toEqual([]);
  });

  test("gel et pluie en cours d'après la météo actuelle", () => {
    const current = { temperature: 1, weather_main: 'Rain', timezone: 3600 };
    const alerts = analyse([], current);
    expect(alerts.map((a) => a.type).sort()).toEqual(['gel', 'pluie']);
    expect(alerts.every((a) => a.source === 'actuel')).toBe(true);
    expect(alerts.every((a) => a.message.includes('en cours'))).toBe(true);
  });

  test('ignore les prévisions au-delà de 72 heures', () => {
    expect(analyse([item(80, { temp_min: -5 })])).toEqual([]);
  });

  test('trie les alertes : danger, puis vigilance, puis information', () => {
    const alerts = [
      { severity: 'info', date_prevue: '2026-12-14T15:00:00.000Z' },
      { severity: 'danger', date_prevue: '2026-12-15T06:00:00.000Z' },
      { severity: 'warning', date_prevue: '2026-12-14T13:00:00.000Z' },
      { severity: 'danger', date_prevue: '2026-12-14T21:00:00.000Z' },
    ];
    expect(trierAlertes(alerts).map((a) => `${a.severity}@${a.date_prevue.slice(8, 13)}`)).toEqual([
      'danger@14T21',
      'danger@15T06',
      'warning@14T13',
      'info@14T15',
    ]);
  });
});

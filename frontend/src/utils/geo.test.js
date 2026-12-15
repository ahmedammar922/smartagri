import { describe, test, expect, vi, afterEach } from 'vitest';
import {
  toLatLng,
  wrapLongitude,
  formatCoord,
  parcellesGeolocalisees,
  messageGeolocalisation,
  positionActuelle,
} from './geo';

describe('coordonnées saisies dans le formulaire', () => {
  test('des champs remplis donnent un point', () => {
    expect(toLatLng('36.7256', '9.1817')).toEqual({ lat: 36.7256, lng: 9.1817 });
    expect(toLatLng(34.7984, 10.6151)).toEqual({ lat: 34.7984, lng: 10.6151 });
    expect(toLatLng('0', '0')).toEqual({ lat: 0, lng: 0 });
  });

  test('un champ vide, invalide ou hors limites ne donne pas de point', () => {
    expect(toLatLng('', '')).toBeNull();
    expect(toLatLng('36.7', '')).toBeNull();
    expect(toLatLng(null, 9.1)).toBeNull();
    expect(toLatLng('abc', '9.1')).toBeNull();
    expect(toLatLng('91', '9.1')).toBeNull();
    expect(toLatLng('36.7', '-181')).toBeNull();
  });

  test('6 décimales sont gardées (environ 10 cm)', () => {
    expect(formatCoord(36.7256)).toBe('36.725600');
    expect(formatCoord(-0.1234567)).toBe('-0.123457');
  });
});

describe('longitude après un tour du monde sur la carte', () => {
  test('une longitude normale ne change pas', () => {
    expect(wrapLongitude(10.6)).toBe(10.6);
    expect(wrapLongitude(-180)).toBe(-180);
    expect(wrapLongitude(180)).toBe(180);
  });

  test('une longitude hors limites est ramenée dans [-180, 180]', () => {
    expect(wrapLongitude(370)).toBeCloseTo(10);
    expect(wrapLongitude(-370)).toBeCloseTo(-10);
    expect(wrapLongitude(190)).toBeCloseTo(-170);
  });
});

describe('autres parcelles affichées sur la carte', () => {
  const parcelles = [
    { id: 1, nom: 'Oliveraie Nord', latitude: 34.7984, longitude: 10.6151 },
    { id: 2, nom: 'Potager familial', latitude: null, longitude: null },
    { id: 3, nom: 'Blé dur', latitude: '36.7256', longitude: '9.1817' },
  ];

  test('seules les parcelles géolocalisées sont gardées', () => {
    expect(parcellesGeolocalisees(parcelles).map((p) => p.nom)).toEqual(['Oliveraie Nord', 'Blé dur']);
  });

  test('la parcelle en cours de modification est exclue', () => {
    const autres = parcellesGeolocalisees(parcelles, 3);
    expect(autres).toEqual([{ id: 1, nom: 'Oliveraie Nord', point: { lat: 34.7984, lng: 10.6151 } }]);
  });

  test('sans parcelles, la liste est vide', () => {
    expect(parcellesGeolocalisees(undefined)).toEqual([]);
  });
});

describe('position GPS de l’appareil', () => {
  const geolocation = globalThis.navigator.geolocation;
  afterEach(() => {
    Object.defineProperty(globalThis.navigator, 'geolocation', { value: geolocation, configurable: true });
  });

  test('la position est renvoyée en { lat, lng }', async () => {
    const getCurrentPosition = vi.fn((ok) => ok({ coords: { latitude: 36.8, longitude: 10.18 } }));
    Object.defineProperty(globalThis.navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
    await expect(positionActuelle()).resolves.toEqual({ lat: 36.8, lng: 10.18 });
  });

  test('sans géolocalisation, un message clair est donné', async () => {
    Object.defineProperty(globalThis.navigator, 'geolocation', { value: undefined, configurable: true });
    const error = await positionActuelle().catch((e) => e);
    expect(messageGeolocalisation(error)).toBe("La géolocalisation n'est pas disponible sur cet appareil.");
  });

  test('messages des erreurs du navigateur', () => {
    expect(messageGeolocalisation({ code: 1 })).toMatch(/Autorisez/);
    expect(messageGeolocalisation({ code: 3 })).toMatch(/saisissez les coordonnées/);
  });
});

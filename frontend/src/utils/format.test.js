import { describe, test, expect } from 'vitest';
import { parseDate, formatDate, toInputDate, todayInput, formatMois, formatNombre } from './format';

describe('dates renvoyées par l’API', () => {
  test('une date AAAA-MM-JJ est lue comme une date locale (pas de jour de décalage)', () => {
    const date = parseDate('2026-03-01');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(1);
    expect(formatDate('2026-03-01')).toBe('01/03/2026');
  });

  test('un champ date reçoit la valeur telle quelle', () => {
    expect(toInputDate('2026-03-01')).toBe('2026-03-01');
    expect(toInputDate(null)).toBe('');
    expect(toInputDate('')).toBe('');
  });

  test('un horodatage complet est converti en date locale', () => {
    const local = new Date(2026, 2, 1, 0, 0, 0);
    expect(toInputDate(local.toISOString())).toBe('2026-03-01');
  });

  test('valeurs absentes ou invalides', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate('pas une date')).toBe('-');
    expect(parseDate(undefined)).toBeNull();
  });

  test('date du jour au format des champs date', () => {
    expect(todayInput(new Date(2026, 11, 4))).toBe('2026-12-04');
  });
});

describe('nombres et mois', () => {
  test('mois du graphique des récoltes', () => {
    expect(formatMois('2026-12')).toMatch(/déc\.? 2026/);
    expect(formatMois('inconnu')).toBe('inconnu');
  });

  test('nombres au format français', () => {
    expect(formatNombre(1234.5).replace(/\s/g, ' ')).toBe('1 234,5');
    expect(formatNombre('abc')).toBe('0');
  });
});

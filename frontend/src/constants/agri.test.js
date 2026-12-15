import { describe, test, expect } from 'vitest';
import { createRequire } from 'node:module';
import {
  TYPES_INTERVENTION,
  CATEGORIES_DEPENSE,
  QUALITES_RECOLTE,
  STATUTS_CULTURE,
  ROLES,
  INTERVENTION_STYLES,
  interventionStyle,
} from './agri';

const require = createRequire(import.meta.url);
const backend = require('../../../backend/src/constants.js');

describe('listes partagées avec le serveur', () => {
  test('les valeurs proposées par les formulaires sont celles acceptées par le backend', () => {
    expect(TYPES_INTERVENTION).toEqual(backend.TYPES_INTERVENTION);
    expect(CATEGORIES_DEPENSE).toEqual(backend.CATEGORIES_DEPENSE);
    expect(QUALITES_RECOLTE).toEqual(backend.QUALITES_RECOLTE);
    expect(STATUTS_CULTURE.map((s) => s.value)).toEqual(backend.STATUTS_CULTURE);
    expect(ROLES.map((r) => r.value)).toEqual(backend.ROLES);
  });

  test("le rôle visiteur n'existe pas en base (visiteur = personne non connectée)", () => {
    expect(ROLES.map((r) => r.value)).not.toContain('visiteur');
  });
});

describe('icônes des interventions', () => {
  test('chaque type a sa propre icône', () => {
    for (const type of TYPES_INTERVENTION) {
      expect(INTERVENTION_STYLES[type], type).toBeDefined();
    }
    const icons = new Set(TYPES_INTERVENTION.map((type) => INTERVENTION_STYLES[type].icon));
    expect(icons.size).toBe(TYPES_INTERVENTION.length);
  });

  test('un type inconnu reçoit le style « Autre »', () => {
    expect(interventionStyle('Inconnu')).toBe(INTERVENTION_STYLES.Autre);
  });
});

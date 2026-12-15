import { describe, test, expect } from 'vitest';
import {
  isValidDate,
  firstError,
  validateRegister,
  validateLogin,
  validateProfile,
  validateParcelle,
  validateCulture,
  validateIntervention,
  validateRecolte,
  validateDepense,
} from './validation';

describe('isValidDate', () => {
  test('accepte une date AAAA-MM-JJ qui existe', () => {
    expect(isValidDate('2026-02-28')).toBe(true);
    expect(isValidDate('2028-02-29')).toBe(true);
  });

  test('refuse les dates impossibles ou mal formées', () => {
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('14/12/2026')).toBe(false);
    expect(isValidDate('')).toBe(false);
    expect(isValidDate(null)).toBe(false);
  });
});

describe('Compte', () => {
  test('inscription valide', () => {
    expect(
      validateRegister({ nom: 'Edam', email: 'edam@test.tn', mot_de_passe: 'secret1', confirmation: 'secret1' })
    ).toEqual({});
  });

  test('inscription : messages identiques à ceux du serveur', () => {
    const errors = validateRegister({ nom: ' ', email: 'pas-un-email', mot_de_passe: '123', confirmation: '123' });
    expect(errors).toEqual({
      nom: 'Le nom est requis.',
      email: 'Email invalide.',
      mot_de_passe: 'Le mot de passe doit contenir entre 6 et 128 caractères.',
    });
    expect(firstError(errors)).toBe('Le nom est requis.');
  });

  test('inscription : confirmation différente', () => {
    const errors = validateRegister({ nom: 'Edam', email: 'e@t.tn', mot_de_passe: 'secret1', confirmation: 'secret2' });
    expect(errors).toEqual({ confirmation: 'Les mots de passe ne correspondent pas.' });
  });

  test('connexion et profil', () => {
    expect(validateLogin({ email: '', mot_de_passe: '' })).toEqual({
      email: "L'email est requis.",
      mot_de_passe: 'Le mot de passe est requis.',
    });
    expect(validateProfile({ nom: 'a'.repeat(101), email: 'e@t.tn' })).toEqual({
      nom: 'Le nom ne doit pas dépasser 100 caractères.',
    });
  });
});

describe('validateParcelle', () => {
  const valide = { nom: 'Oliveraie', surface_ha: '3.5', latitude: '', longitude: '', type_sol: '', description: '' };

  test('les champs facultatifs peuvent rester vides', () => {
    expect(validateParcelle(valide)).toEqual({});
  });

  test('nom et surface obligatoires, surface positive', () => {
    expect(validateParcelle({ ...valide, nom: '', surface_ha: '' })).toEqual({
      nom: 'Le nom de la parcelle est requis.',
      surface_ha: 'La surface est requise.',
    });
    expect(validateParcelle({ ...valide, surface_ha: '0' }).surface_ha).toBe('La surface doit être un nombre positif.');
    expect(validateParcelle({ ...valide, surface_ha: '-2' }).surface_ha).toBe('La surface doit être un nombre positif.');
  });

  test('latitude et longitude vont ensemble et restent dans leurs bornes', () => {
    expect(validateParcelle({ ...valide, latitude: '34.7' })).toEqual({
      longitude: 'Renseignez la latitude et la longitude ensemble.',
    });
    expect(validateParcelle({ ...valide, latitude: '95', longitude: '200' })).toEqual({
      latitude: 'La latitude doit être comprise entre -90 et 90.',
      longitude: 'La longitude doit être comprise entre -180 et 180.',
    });
    expect(validateParcelle({ ...valide, latitude: '34.7406', longitude: '10.76' })).toEqual({});
  });
});

describe('Données d’une parcelle', () => {
  test('culture : la récolte prévue ne précède pas le semis', () => {
    expect(validateCulture({ nom_culture: 'Blé', date_semis: '2026-11-10', date_recolte_prevue: '2026-10-01' })).toEqual({
      date_recolte_prevue: 'La date de récolte prévue doit être postérieure à la date de semis.',
    });
    expect(validateCulture({ nom_culture: 'Blé', date_semis: '2026-11-10', date_recolte_prevue: '2026-11-10' })).toEqual({});
    expect(validateCulture({ nom_culture: 'Blé', statut: 'perdu' })).toEqual({ statut: 'Statut de culture invalide.' });
  });

  test('intervention : type connu, date obligatoire, dose numérique', () => {
    expect(validateIntervention({ type: 'Arrosage', date: '2026-12-14' })).toEqual({});
    expect(validateIntervention({ type: 'Danse', date: '' })).toEqual({
      type: "Type d'intervention inconnu.",
      date: 'La date est requise.',
    });
    // dose : float (diagramme UML du CDC), comme côté serveur
    expect(validateIntervention({ type: 'Taille', date: '2026-12-14', dose: '2.5' })).toEqual({});
    expect(validateIntervention({ type: 'Taille', date: '2026-12-14', dose: '' })).toEqual({});
    for (const dose of ['2 L/ha', '0', '-1']) {
      expect(validateIntervention({ type: 'Taille', date: '2026-12-14', dose })).toEqual({
        dose: 'La dose doit être un nombre positif.',
      });
    }
  });

  test('récolte : quantité positive, prix positif ou nul', () => {
    expect(validateRecolte({ quantite_kg: '120', date_recolte: '2026-12-01', qualite: 'Bonne', prix_vente_unitaire: '' })).toEqual({});
    expect(validateRecolte({ quantite_kg: '120', date_recolte: '2026-12-01', prix_vente_unitaire: '0' })).toEqual({});
    expect(validateRecolte({ quantite_kg: '0', date_recolte: '2026-12-01', qualite: 'Top', prix_vente_unitaire: '-1' })).toEqual({
      quantite_kg: 'La quantité doit être un nombre positif.',
      qualite: 'Qualité invalide.',
      prix_vente_unitaire: 'Le prix doit être un nombre positif ou nul.',
    });
  });

  test('dépense : catégorie connue, montant positif', () => {
    expect(validateDepense({ categorie: "Main d'œuvre", montant: '250', date: '2026-12-01' })).toEqual({});
    expect(validateDepense({ categorie: 'Loisirs', montant: '0', date: '2026-02-30' })).toEqual({
      categorie: 'Catégorie de dépense inconnue.',
      montant: 'Le montant doit être un nombre positif.',
      date: 'La date est invalide.',
    });
  });
});

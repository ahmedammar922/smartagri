// Validation côté client (CDC §2.3) : mêmes règles et mêmes messages que
// backend/src/validators/index.js. Le serveur revalide toujours chaque requête.
import {
  TYPES_INTERVENTION,
  CATEGORIES_DEPENSE,
  QUALITES_RECOLTE,
  STATUTS_CULTURE,
} from '../constants/agri';

export const MAX_DECIMAL = 99999999; // limite des colonnes DECIMAL(10,2)
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';
const toNumber = (value) => (isBlank(value) ? null : Number(value));

export function isValidDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === 'string' ? value : '');
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function text(errors, data, field, { max, label, required = false, missing }) {
  const value = data[field];
  if (isBlank(value)) {
    if (required) errors[field] = missing;
    return;
  }
  if (String(value).trim().length > max) {
    errors[field] = `${label} ne doit pas dépasser ${max} caractères.`;
  }
}

function number(errors, data, field, { required = false, missing, invalid, min = 0, strict = true }) {
  const value = toNumber(data[field]);
  if (value === null) {
    if (required) errors[field] = missing;
    return;
  }
  const tooSmall = strict ? value <= min : value < min;
  if (!Number.isFinite(value) || tooSmall || value > MAX_DECIMAL) errors[field] = invalid;
}

function date(errors, data, field, { required = false, missing, invalid }) {
  const value = data[field];
  if (isBlank(value)) {
    if (required) errors[field] = missing;
    return;
  }
  if (!isValidDate(String(value))) errors[field] = invalid;
}

function oneOf(errors, data, field, values, { required = false, missing, invalid }) {
  const value = data[field];
  if (isBlank(value)) {
    if (required) errors[field] = missing;
    return;
  }
  if (!values.includes(value)) errors[field] = invalid;
}

function email(errors, data, field = 'email') {
  const value = String(data[field] ?? '').trim();
  if (!value) errors[field] = "L'email est requis.";
  else if (!EMAIL.test(value)) errors[field] = 'Email invalide.';
  else if (value.length > 255) errors[field] = "L'email ne doit pas dépasser 255 caractères.";
}

export function firstError(errors) {
  return Object.values(errors || {})[0] || null;
}

// ==================== COMPTE ====================
export function validateRegister(data) {
  const errors = {};
  text(errors, data, 'nom', { required: true, missing: 'Le nom est requis.', max: 100, label: 'Le nom' });
  email(errors, data);
  const password = data.mot_de_passe ?? '';
  if (password.length < 6 || password.length > 128) {
    errors.mot_de_passe = 'Le mot de passe doit contenir entre 6 et 128 caractères.';
  } else if (password !== data.confirmation) {
    errors.confirmation = 'Les mots de passe ne correspondent pas.';
  }
  return errors;
}

export function validateLogin(data) {
  const errors = {};
  email(errors, data);
  if (!data.mot_de_passe) errors.mot_de_passe = 'Le mot de passe est requis.';
  return errors;
}

export function validateProfile(data) {
  const errors = {};
  text(errors, data, 'nom', { required: true, missing: 'Le nom est requis.', max: 100, label: 'Le nom' });
  email(errors, data);
  return errors;
}

// ==================== PARCELLES ====================
export function validateParcelle(data) {
  const errors = {};
  text(errors, data, 'nom', {
    required: true,
    missing: 'Le nom de la parcelle est requis.',
    max: 100,
    label: 'Le nom',
  });
  number(errors, data, 'surface_ha', {
    required: true,
    missing: 'La surface est requise.',
    invalid: 'La surface doit être un nombre positif.',
  });

  const latitude = toNumber(data.latitude);
  const longitude = toNumber(data.longitude);
  if ((latitude === null) !== (longitude === null)) {
    errors[latitude === null ? 'latitude' : 'longitude'] =
      'Renseignez la latitude et la longitude ensemble.';
  } else if (latitude !== null) {
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      errors.latitude = 'La latitude doit être comprise entre -90 et 90.';
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      errors.longitude = 'La longitude doit être comprise entre -180 et 180.';
    }
  }

  text(errors, data, 'type_sol', { max: 50, label: 'Le type de sol' });
  text(errors, data, 'description', { max: 1000, label: 'La description' });
  return errors;
}

// ==================== DONNÉES D'UNE PARCELLE ====================
export function validateCulture(data) {
  const errors = {};
  text(errors, data, 'nom_culture', {
    required: true,
    missing: 'Le nom de la culture est requis.',
    max: 100,
    label: 'Le nom de la culture',
  });
  date(errors, data, 'date_semis', { invalid: 'La date de semis est invalide.' });
  date(errors, data, 'date_recolte_prevue', { invalid: 'La date de récolte prévue est invalide.' });
  if (
    !errors.date_semis &&
    !errors.date_recolte_prevue &&
    !isBlank(data.date_semis) &&
    !isBlank(data.date_recolte_prevue) &&
    data.date_recolte_prevue < data.date_semis
  ) {
    errors.date_recolte_prevue = 'La date de récolte prévue doit être postérieure à la date de semis.';
  }
  oneOf(errors, data, 'statut', STATUTS_CULTURE.map((s) => s.value), {
    invalid: 'Statut de culture invalide.',
  });
  text(errors, data, 'notes', { max: 1000, label: 'Le texte des notes' });
  return errors;
}

export function validateIntervention(data) {
  const errors = {};
  oneOf(errors, data, 'type', TYPES_INTERVENTION, {
    required: true,
    missing: "Le type d'intervention est requis.",
    invalid: "Type d'intervention inconnu.",
  });
  date(errors, data, 'date', { required: true, missing: 'La date est requise.', invalid: 'La date est invalide.' });
  text(errors, data, 'description', { max: 1000, label: 'La description' });
  text(errors, data, 'produit_utilise', { max: 100, label: 'Le produit utilisé' });
  number(errors, data, 'dose', { invalid: 'La dose doit être un nombre positif.' });
  return errors;
}

export function validateRecolte(data) {
  const errors = {};
  number(errors, data, 'quantite_kg', {
    required: true,
    missing: 'La quantité est requise.',
    invalid: 'La quantité doit être un nombre positif.',
  });
  date(errors, data, 'date_recolte', {
    required: true,
    missing: 'La date de récolte est requise.',
    invalid: 'La date de récolte est invalide.',
  });
  oneOf(errors, data, 'qualite', QUALITES_RECOLTE, { invalid: 'Qualité invalide.' });
  number(errors, data, 'prix_vente_unitaire', {
    invalid: 'Le prix doit être un nombre positif ou nul.',
    strict: false,
  });
  return errors;
}

export function validateDepense(data) {
  const errors = {};
  oneOf(errors, data, 'categorie', CATEGORIES_DEPENSE, {
    required: true,
    missing: 'La catégorie est requise.',
    invalid: 'Catégorie de dépense inconnue.',
  });
  number(errors, data, 'montant', {
    required: true,
    missing: 'Le montant est requis.',
    invalid: 'Le montant doit être un nombre positif.',
  });
  date(errors, data, 'date', { required: true, missing: 'La date est requise.', invalid: 'La date est invalide.' });
  text(errors, data, 'description', { max: 255, label: 'La description' });
  return errors;
}

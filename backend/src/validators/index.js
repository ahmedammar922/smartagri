const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const {
  TYPES_INTERVENTION,
  CATEGORIES_DEPENSE,
  QUALITES_RECOLTE,
  STATUTS_CULTURE,
  ROLES,
} = require('../constants');

// Le middleware sanitize a déjà transformé les chaînes vides en null :
// un champ facultatif non rempli vaut null (ou est absent).
const OPTIONAL = { values: 'null' };
const MAX_DECIMAL = 99999999; // limite des colonnes DECIMAL(10,2)

const idRules = (names) =>
  names.map((name) => param(name).isInt({ min: 1 }).withMessage('Identifiant invalide.').toInt());

const withParams = (paramNames, rules) => [...idRules(paramNames), ...rules, validate];

const requiredText = (field, max, missingMessage, label) =>
  body(field)
    .notEmpty().withMessage(missingMessage).bail()
    .isLength({ max }).withMessage(`${label} ne doit pas dépasser ${max} caractères.`);

const optionalText = (field, max, label) =>
  body(field)
    .optional(OPTIONAL)
    .isLength({ max }).withMessage(`${label} ne doit pas dépasser ${max} caractères.`);

const requiredDate = (field, missingMessage, invalidMessage) =>
  body(field)
    .notEmpty().withMessage(missingMessage).bail()
    .isISO8601({ strict: true }).withMessage(invalidMessage);

const optionalDate = (field, invalidMessage) =>
  body(field).optional(OPTIONAL).isISO8601({ strict: true }).withMessage(invalidMessage);

const positiveNumber = (field, missingMessage, invalidMessage) =>
  body(field)
    .notEmpty().withMessage(missingMessage).bail()
    .isFloat({ gt: 0, max: MAX_DECIMAL }).withMessage(invalidMessage)
    .toFloat();

const email = () =>
  body('email')
    .notEmpty().withMessage("L'email est requis.").bail()
    .isEmail().withMessage('Email invalide.').bail()
    .isLength({ max: 255 }).withMessage("L'email ne doit pas dépasser 255 caractères.");

const password = (min) =>
  body('mot_de_passe')
    .custom((value) => typeof value === 'string').withMessage('Le mot de passe est requis.').bail()
    .isLength({ min, max: 128 })
    .withMessage(min > 1
      ? `Le mot de passe doit contenir entre ${min} et 128 caractères.`
      : 'Le mot de passe est requis.');

// ==================== AUTH ====================
const register = [
  requiredText('nom', 100, 'Le nom est requis.', 'Le nom'),
  email(),
  password(6),
  validate,
];

const login = [email(), password(1), validate];

const updateProfile = [
  optionalText('nom', 100, 'Le nom'),
  body('email')
    .optional(OPTIONAL)
    .isEmail().withMessage('Email invalide.').bail()
    .isLength({ max: 255 }).withMessage("L'email ne doit pas dépasser 255 caractères."),
  validate,
];

// ==================== PARCELLES ====================
const parcelleRules = [
  requiredText('nom', 100, 'Le nom de la parcelle est requis.', 'Le nom'),
  positiveNumber('surface_ha', 'La surface est requise.', 'La surface doit être un nombre positif.'),
  body('latitude')
    .optional(OPTIONAL)
    .isFloat({ min: -90, max: 90 }).withMessage('La latitude doit être comprise entre -90 et 90.')
    .toFloat(),
  body('longitude')
    .optional(OPTIONAL)
    .isFloat({ min: -180, max: 180 }).withMessage('La longitude doit être comprise entre -180 et 180.')
    .toFloat(),
  body('longitude').custom((value, { req }) => {
    const hasLatitude = req.body.latitude !== null && req.body.latitude !== undefined;
    const hasLongitude = value !== null && value !== undefined;
    if (hasLatitude !== hasLongitude) {
      throw new Error('Renseignez la latitude et la longitude ensemble.');
    }
    return true;
  }),
  optionalText('type_sol', 50, 'Le type de sol'),
  optionalText('description', 1000, 'La description'),
];

// ==================== CULTURES ====================
const cultureRules = [
  requiredText('nom_culture', 100, 'Le nom de la culture est requis.', 'Le nom de la culture'),
  optionalDate('date_semis', 'La date de semis est invalide.'),
  optionalDate('date_recolte_prevue', 'La date de récolte prévue est invalide.')
    .bail()
    .custom((value, { req }) => {
      if (req.body.date_semis && value < req.body.date_semis) {
        throw new Error('La date de récolte prévue doit être postérieure à la date de semis.');
      }
      return true;
    }),
  body('statut').optional(OPTIONAL).isIn(STATUTS_CULTURE).withMessage('Statut de culture invalide.'),
  optionalText('notes', 1000, 'Le texte des notes'),
];

// ==================== INTERVENTIONS ====================
const interventionRules = [
  body('type')
    .notEmpty().withMessage("Le type d'intervention est requis.").bail()
    .isIn(TYPES_INTERVENTION).withMessage("Type d'intervention inconnu."),
  requiredDate('date', 'La date est requise.', 'La date est invalide.'),
  optionalText('description', 1000, 'La description'),
  optionalText('produit_utilise', 100, 'Le produit utilisé'),
  body('dose')
    .optional(OPTIONAL)
    .isFloat({ gt: 0, max: MAX_DECIMAL }).withMessage('La dose doit être un nombre positif.')
    .toFloat(),
];

// ==================== RÉCOLTES ====================
const recolteRules = [
  positiveNumber('quantite_kg', 'La quantité est requise.', 'La quantité doit être un nombre positif.'),
  requiredDate('date_recolte', 'La date de récolte est requise.', 'La date de récolte est invalide.'),
  body('qualite').optional(OPTIONAL).isIn(QUALITES_RECOLTE).withMessage('Qualité invalide.'),
  body('prix_vente_unitaire')
    .optional(OPTIONAL)
    .isFloat({ min: 0, max: MAX_DECIMAL }).withMessage('Le prix doit être un nombre positif ou nul.')
    .toFloat(),
];

// ==================== DÉPENSES ====================
const depenseRules = [
  body('categorie')
    .notEmpty().withMessage('La catégorie est requise.').bail()
    .isIn(CATEGORIES_DEPENSE).withMessage('Catégorie de dépense inconnue.'),
  positiveNumber('montant', 'Le montant est requis.', 'Le montant doit être un nombre positif.'),
  requiredDate('date', 'La date est requise.', 'La date est invalide.'),
  optionalText('description', 255, 'La description'),
];

module.exports = {
  ids: (...names) => [...idRules(names), validate],
  register,
  login,
  updateProfile,
  parcelle: (...paramNames) => withParams(paramNames, parcelleRules),
  culture: (...paramNames) => withParams(paramNames, cultureRules),
  intervention: (...paramNames) => withParams(paramNames, interventionRules),
  recolte: (...paramNames) => withParams(paramNames, recolteRules),
  depense: (...paramNames) => withParams(paramNames, depenseRules),
  updateRole: withParams(['id'], [
    body('role').isIn(ROLES).withMessage('Rôle invalide : choisissez agriculteur ou admin.'),
  ]),
};

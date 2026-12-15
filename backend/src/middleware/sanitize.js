// Normalise les données reçues avant la validation :
// - supprime les espaces en trop et normalise l'Unicode ;
// - retire les balises HTML (protection contre le XSS stocké) ;
// - transforme les chaînes vides en null, pour que les champs facultatifs
//   non remplis soient enregistrés à NULL au lieu de provoquer une erreur SQL.
// Les mots de passe ne sont jamais modifiés.
const UNTOUCHED_FIELDS = new Set(['mot_de_passe', 'password']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const HTML_TAG = /<\/?[a-z!][^>]*>/gi;

function clean(value) {
  if (typeof value === 'string') {
    const text = value.normalize('NFC').replace(HTML_TAG, '').trim();
    return text === '' ? null : text;
  }
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') return cleanObject(value);
  return value;
}

function cleanObject(source) {
  const result = {};
  for (const [key, value] of Object.entries(source)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    result[key] = UNTOUCHED_FIELDS.has(key) ? value : clean(value);
  }
  return result;
}

function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    req.body = cleanObject(req.body);
  }
  next();
}

module.exports = sanitizeBody;
module.exports.clean = clean;

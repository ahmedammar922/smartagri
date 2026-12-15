// Formatage des dates et montants.
// L'API renvoie les colonnes DATE au format "AAAA-MM-JJ" : on les lit comme des
// dates locales, sinon new Date("2026-03-01") (minuit UTC) peut afficher la veille.

const pad = (n) => String(n).padStart(2, '0');
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

// Date du jour (ou de `date`) au format AAAA-MM-JJ, en heure locale.
export function todayInput(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const text = String(value);
  const match = DATE_ONLY.exec(text);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, options) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString('fr-FR', options) : '-';
}

// Valeur d'un <input type="date"> à partir d'une date renvoyée par l'API.
export function toInputDate(value) {
  if (!value) return '';
  const text = String(value);
  if (DATE_ONLY.test(text)) return text;
  const date = parseDate(text);
  return date ? todayInput(date) : '';
}

// "2026-12" -> "déc. 2026"
export function formatMois(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value || ''));
  if (!match) return value || '';
  return new Date(Number(match[1]), Number(match[2]) - 1, 1).toLocaleDateString('fr-FR', {
    month: 'short',
    year: 'numeric',
  });
}

export function formatNombre(value, maximumFractionDigits = 2) {
  const number = Number(value);
  return (Number.isFinite(number) ? number : 0).toLocaleString('fr-FR', { maximumFractionDigits });
}

export function formatTND(value) {
  return `${formatNombre(value)} TND`;
}

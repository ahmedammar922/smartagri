// Génération de CSV compatible Excel (version française) :
// séparateur « ; », virgule décimale, valeurs échappées.
const SEPARATOR = ';';
const NUMBER_LIKE = /^-?\d+(,\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;

// Montant au format français : 1234.5 -> "1234,50"
function csvNumber(value) {
  const number = Number(value);
  return (Number.isFinite(number) ? number : 0).toFixed(2).replace('.', ',');
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Empêche Excel d'interpréter une cellule texte comme une formule (injection CSV).
  if (!NUMBER_LIKE.test(text) && FORMULA_START.test(text)) text = `'${text}`;
  if (/[";\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function csvRow(values) {
  return values.map(csvCell).join(SEPARATOR);
}

module.exports = { csvRow, csvCell, csvNumber };

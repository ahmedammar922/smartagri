const { validationResult } = require('express-validator');

// Termine la requête avec un code 400 si une règle de validation a échoué.
// À placer après les règles express-validator d'une route.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result
    .array({ onlyFirstError: true })
    .map((error) => ({ champ: error.path, message: error.msg }));

  return res.status(400).json({ message: errors[0].message, errors });
}

module.exports = validate;

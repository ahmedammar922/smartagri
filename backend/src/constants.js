// Valeurs autorisées côté serveur.
// À garder alignées avec frontend/src/constants/agri.js.


module.exports = {
  TYPES_INTERVENTION: [
    'Arrosage',
    'Taille',
    'Labour',
    'Traitement phytosanitaire',
    'Fertilisation',
    'Désherbage',
    'Réparation',
    'Autre',
  ],
  CATEGORIES_DEPENSE: ['Intrants', "Main d'œuvre", 'Matériel', 'Transport', 'Énergie', 'Autre'],
  QUALITES_RECOLTE: ['Excellente', 'Bonne', 'Moyenne', 'Faible'],
  STATUTS_CULTURE: ['en_cours', 'termine'],
  ROLES: ['agriculteur', 'admin'],
};

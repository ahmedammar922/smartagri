// Listes de référence de l'application.
// À garder alignées avec backend/src/constants.js (vérifié par src/constants/agri.test.js).
import {
  LuDroplets,
  LuScissors,
  LuTractor,
  LuSprayCan,
  LuLeaf,
  LuShovel,
  LuWrench,
  LuEllipsis,
} from 'react-icons/lu';

export const TYPES_INTERVENTION = [
  'Arrosage',
  'Taille',
  'Labour',
  'Traitement phytosanitaire',
  'Fertilisation',
  'Désherbage',
  'Réparation',
  'Autre',
];

export const CATEGORIES_DEPENSE = ['Intrants', "Main d'œuvre", 'Matériel', 'Transport', 'Énergie', 'Autre'];

export const QUALITES_RECOLTE = ['Excellente', 'Bonne', 'Moyenne', 'Faible'];

export const STATUTS_CULTURE = [
  { value: 'en_cours', label: 'En cours' },
  { value: 'termine', label: 'Terminée' },
];

export const TYPES_SOL = ['Argileux', 'Sableux', 'Limoneux', 'Calcaire', 'Humifère'];

// Le visiteur n'a pas de compte : seuls ces deux rôles existent en base.
export const ROLES = [
  { value: 'agriculteur', label: 'Agriculteur' },
  { value: 'admin', label: 'Administrateur' },
];

// Icône et couleurs propres à chaque type d'intervention (CDC §4.1).
export const INTERVENTION_STYLES = {
  Arrosage: { icon: LuDroplets, className: 'bg-sky-100 text-sky-700' },
  Taille: { icon: LuScissors, className: 'bg-violet-100 text-violet-700' },
  Labour: { icon: LuTractor, className: 'bg-amber-100 text-amber-800' },
  'Traitement phytosanitaire': { icon: LuSprayCan, className: 'bg-rose-100 text-rose-700' },
  Fertilisation: { icon: LuLeaf, className: 'bg-lime-100 text-lime-800' },
  Désherbage: { icon: LuShovel, className: 'bg-orange-100 text-orange-800' },
  Réparation: { icon: LuWrench, className: 'bg-slate-200 text-slate-700' },
  Autre: { icon: LuEllipsis, className: 'bg-emerald-100 text-emerald-800' },
};

export function interventionStyle(type) {
  return INTERVENTION_STYLES[type] || INTERVENTION_STYLES.Autre;
}

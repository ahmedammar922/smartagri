import { interventionStyle } from '../constants/agri';

const SIZES = {
  xs: { box: 'w-6 h-6', icon: 'w-3.5 h-3.5' },
  sm: { box: 'w-8 h-8', icon: 'w-4 h-4' },
  md: { box: 'w-10 h-10', icon: 'w-[18px] h-[18px]' },
};

// Pastille illustrant un type d'intervention (arrosage, taille, labour…).
export default function InterventionIcon({ type, size = 'md', className = '' }) {
  const { icon: Icon, className: tone } = interventionStyle(type);
  const dims = SIZES[size] || SIZES.md;
  return (
    <span
      className={`${dims.box} ${tone} rounded-full flex items-center justify-center shrink-0 ${className}`}
      title={type}
      data-testid="intervention-icon"
    >
      <Icon className={dims.icon} aria-hidden="true" />
    </span>
  );
}

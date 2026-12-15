// Message d'erreur affiché sous un champ de formulaire.
export default function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs font-medium text-red-600" role="alert">
      {message}
    </p>
  );
}

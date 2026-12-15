import { Component } from 'react';

// Affiche un message clair au lieu d'une page blanche si une page ne peut pas
// être chargée (par exemple hors ligne, avant sa mise en cache).
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, resetKey: props.resetKey };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  // Changement de page : on efface l'erreur précédente.
  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error) {
    console.error('[SmartAgri] Erreur d’affichage :', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md text-center bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <h1 className="font-display text-lg font-bold text-slate-900">Impossible d&apos;afficher cette page</h1>
          <p className="text-sm text-slate-500 mt-2">
            {offline
              ? "Cette page n'est pas encore disponible hors ligne. Retrouvez une connexion puis réessayez."
              : 'Une erreur inattendue est survenue.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#15803D] text-white text-sm font-semibold"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuSprout, LuUser, LuMail, LuLock, LuArrowRight } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { validateRegister, firstError } from '../utils/validation';
import { errorMessage, fieldErrors } from '../services/api';
import FieldError from '../components/FieldError';

const fieldClass = (error) =>
  `w-full pl-10 pr-4 py-2.5 rounded-lg border ${
    error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300 focus:border-[#166534] focus:ring-[#166534]/15'
  } bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 outline-none transition-all text-sm`;

export default function RegisterPage() {
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateRegister({ nom, email, mot_de_passe: password, confirmation: confirmPassword });
    setErrors(validation);
    if (firstError(validation)) {
      toast.error(firstError(validation));
      return;
    }
    setLoading(true);
    try {
      await register(nom, email, password);
      toast.success('Inscription réussie ! Bienvenue sur SmartAgri');
      navigate('/dashboard');
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(errorMessage(error, "Erreur lors de l'inscription"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F8F5]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#166534] via-[#15803D] to-[#14532d] p-12 flex-col justify-between text-white">
        <Link to="/" className="flex items-center gap-3 w-fit">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center">
            <LuSprout className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display text-xl font-bold block leading-none">SmartAgri</span>
            <span className="text-xs text-emerald-200">Carnet Numérique</span>
          </div>
        </Link>

        <div className="max-w-md">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-4">
            Nouveau Compte
          </span>
          <h2 className="font-display text-4xl font-bold mb-4 leading-tight">
            Digitalisez votre exploitation dès aujourd’hui
          </h2>
          <p className="text-emerald-100/90 text-base leading-relaxed">
            Créez votre compte gratuit et accédez au suivi parcellaire, aux alertes météo et à l’analyse financière en temps réel.
          </p>
        </div>

        <p className="text-emerald-200/80 text-sm">&copy; 2026 SmartAgri — ENET&apos;Com</p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-[#166534] flex items-center justify-center text-white">
              <LuSprout className="w-5 h-5" />
            </div>
            <span className="font-display text-lg font-bold text-[#166534]">SmartAgri</span>
          </div>

          <h1 className="font-display text-2xl font-bold text-slate-900 mb-1.5">Créer un compte</h1>
          <p className="text-sm text-slate-500 mb-7">Remplissez le formulaire pour démarrer</p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Nom complet</label>
              <div className="relative">
                <LuUser className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Ahmed Ammar"
                  required
                  maxLength={100}
                  autoComplete="name"
                  className={fieldClass(errors.nom)}
                />
              </div>
              <FieldError message={errors.nom} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <div className="relative">
                <LuMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  required
                  maxLength={255}
                  autoComplete="email"
                  className={fieldClass(errors.email)}
                />
              </div>
              <FieldError message={errors.email} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Mot de passe</label>
              <div className="relative">
                <LuLock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 caractères"
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  className={fieldClass(errors.mot_de_passe)}
                />
              </div>
              <FieldError message={errors.mot_de_passe} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirmer le mot de passe</label>
              <div className="relative">
                <LuLock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  className={fieldClass(errors.confirmation)}
                />
              </div>
              <FieldError message={errors.confirmation} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#166534] hover:bg-[#15803D] text-white font-semibold rounded-lg shadow-xs transition-all disabled:opacity-50 text-sm mt-2"
            >
              <span>{loading ? 'Inscription...' : "S'inscrire"}</span>
              {!loading && <LuArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Déjà un compte ?{' '}
            <Link to="/login" className="text-[#166534] font-semibold hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

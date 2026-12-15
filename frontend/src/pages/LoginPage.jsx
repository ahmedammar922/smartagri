import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuSprout, LuMail, LuLock, LuArrowRight, LuMap, LuChartColumn, LuCloudSun, LuWallet } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { validateLogin, firstError } from '../utils/validation';
import { errorMessage } from '../services/api';
import FieldError from '../components/FieldError';

const fieldClass = (error) =>
  `w-full pl-10 pr-4 py-2.5 rounded-lg border ${
    error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300 focus:border-[#166534] focus:ring-[#166534]/15'
  } bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 outline-none transition-all text-sm`;

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateLogin({ email, mot_de_passe: password });
    setErrors(validation);
    if (firstError(validation)) return;
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Connexion réussie !');
      navigate('/dashboard');
    } catch (error) {
      toast.error(errorMessage(error, 'Erreur de connexion'));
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
            Espace Exploitant
          </span>
          <h2 className="font-display text-4xl font-bold mb-4 leading-tight">
            Bon retour sur votre exploitation
          </h2>
          <p className="text-emerald-100/90 text-base leading-relaxed">
            Connectez-vous pour consulter vos parcelles, suivre vos interventions et analyser la rentabilité de vos récoltes.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3">
            {[
              { icon: LuMap, label: 'Parcelles & GPS' },
              { icon: LuChartColumn, label: 'Analytique' },
              { icon: LuCloudSun, label: 'Alertes Météo' },
              { icon: LuWallet, label: 'Finances TND' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={i}
                  className="flex items-center gap-2.5 bg-white/10 backdrop-blur-xs border border-white/10 rounded-xl px-4 py-3 text-sm font-medium"
                >
                  <Icon className="w-4 h-4 text-emerald-200 shrink-0" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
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

          <h1 className="font-display text-2xl font-bold text-slate-900 mb-1.5">Se connecter</h1>
          <p className="text-sm text-slate-500 mb-7">
            Entrez vos identifiants pour accéder à votre carnet numérique
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className={fieldClass(errors.mot_de_passe)}
                />
              </div>
              <FieldError message={errors.mot_de_passe} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#166534] hover:bg-[#15803D] text-white font-semibold rounded-lg shadow-xs transition-all disabled:opacity-50 text-sm"
            >
              <span>{loading ? 'Connexion...' : 'Se connecter'}</span>
              {!loading && <LuArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Pas encore de compte ?{' '}
            <Link to="/register" className="text-[#166534] font-semibold hover:underline">
              Créer un compte
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

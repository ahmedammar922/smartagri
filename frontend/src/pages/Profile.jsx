import { useState } from 'react';
import { LuUser, LuMail, LuCheck } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import { authService, errorMessage, fieldErrors } from '../services/api';
import { validateProfile, firstError } from '../utils/validation';
import { formatDate } from '../utils/format';
import FieldError from '../components/FieldError';
import toast from 'react-hot-toast';

const roleLabel = (role) => (role === 'admin' ? 'Administrateur' : 'Agriculteur');

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [nom, setNom] = useState(user?.nom || '');
  const [email, setEmail] = useState(user?.email || '');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateProfile({ nom, email });
    setErrors(validation);
    if (firstError(validation)) {
      toast.error(firstError(validation));
      return;
    }
    setLoading(true);
    try {
      const res = await authService.updateProfile({ nom, email });
      // Le menu et l'en-tête affichent aussitôt le nouveau nom.
      updateUser(res.data.user || { nom, email });
      toast.success('Profil mis à jour !');
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(errorMessage(error, 'Erreur de mise à jour'));
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (error) =>
    `w-full pl-10 pr-4 py-2.5 rounded-lg border ${
      error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300 focus:border-[#166534] focus:ring-[#166534]/15'
    } focus:ring-2 outline-none text-sm`;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">Mon Profil</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Gérez vos informations personnelles et votre compte SmartAgri
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 sm:p-8">
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-100">
          <div className="w-16 h-16 rounded-full bg-[#DCFCE7] text-[#166534] ring-2 ring-[#166534]/15 flex items-center justify-center font-display font-bold text-2xl shrink-0">
            {user?.nom?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">{user?.nom}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-[#ECFDF5] text-[#065F46] rounded-full">
                {roleLabel(user?.role)}
              </span>
              {user?.date_inscription && (
                <span className="text-xs text-slate-400">Membre depuis le {formatDate(user.date_inscription)}</span>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="profil-nom" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nom complet
            </label>
            <div className="relative">
              <LuUser className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profil-nom"
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                required
                maxLength={100}
                autoComplete="name"
                className={inputClass(errors.nom)}
              />
            </div>
            <FieldError message={errors.nom} />
          </div>

          <div>
            <label htmlFor="profil-email" className="block text-sm font-medium text-slate-700 mb-1.5">
              Email
            </label>
            <div className="relative">
              <LuMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profil-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={255}
                autoComplete="email"
                className={inputClass(errors.email)}
              />
            </div>
            <FieldError message={errors.email} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white font-semibold rounded-lg shadow-xs transition-all disabled:opacity-50 text-sm"
          >
            <LuCheck className="w-4 h-4" />
            <span>{loading ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

import { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { authService, SESSION_EXPIRED } from '../services/api';
import { clearOfflineData } from '../services/offlineSync';

const TOKEN_KEY = 'smartagri_token';
const USER_KEY = 'smartagri_user';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    return token && savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  // Jeton refusé par le serveur (expiré, compte supprimé) : retour à la connexion
  // sans recharger la page.
  useEffect(() => {
    const onSessionExpired = () => {
      clearOfflineData();
      setUser(null);
      toast.error('Session expirée : veuillez vous reconnecter.', { id: 'session-expired' });
    };
    window.addEventListener(SESSION_EXPIRED, onSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onSessionExpired);
  }, []);

  const saveSession = async ({ user: account, token }) => {
    // Nouvelle session : on repart d'un cache hors ligne vide.
    await clearOfflineData();
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(account));
    setUser(account);
    return account;
  };

  const login = async (email, mot_de_passe) => {
    const response = await authService.login({ email, mot_de_passe });
    return saveSession(response.data);
  };

  const register = async (nom, email, mot_de_passe) => {
    const response = await authService.register({ nom, email, mot_de_passe });
    return saveSession(response.data);
  };

  // Met à jour le profil affiché (menu, en-tête) après une modification.
  const updateUser = (changes) => {
    const next = { ...user, ...changes };
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    clearOfflineData();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, loading: false }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

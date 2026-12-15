import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Émis quand le serveur refuse le jeton (expiré ou compte supprimé).
export const SESSION_EXPIRED = 'smartagri:session-expired';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartagri_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Un 401 sur le formulaire de connexion ou d'inscription signifie "identifiants
// incorrects" : on laisse la page afficher le message au lieu de la recharger.
const AUTH_FORMS = ['/auth/login', '/auth/register'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthForm = AUTH_FORMS.some((path) => url.startsWith(path));
    if (error.response?.status === 401 && !isAuthForm && localStorage.getItem('smartagri_token')) {
      localStorage.removeItem('smartagri_token');
      localStorage.removeItem('smartagri_user');
      window.dispatchEvent(new Event(SESSION_EXPIRED));
    }
    return Promise.reject(error);
  }
);

// ==================== HORS LIGNE ====================
// Sans réseau, le Service Worker met la requête en file et répond 202 { queued: true }.
export function isQueued(response) {
  return response?.status === 202 && response?.data?.queued === true;
}

// Affiche la confirmation adaptée ; renvoie true si l'action attend la synchronisation.
export function notifySaved(response, successMessage) {
  if (isQueued(response)) {
    toast(response.data.message, { icon: '🕓', duration: 5000 });
    return true;
  }
  toast.success(successMessage);
  return false;
}

export function errorMessage(error, fallback = 'Une erreur est survenue.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response) return fallback;
  return 'Serveur injoignable : vérifiez votre connexion.';
}

// Erreurs de validation renvoyées par le serveur : { champ: message }.
export function fieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return Object.fromEntries(list.map((item) => [item.champ, item.message]));
}

// Identifiant provisoire d'un élément saisi hors ligne, pas encore enregistré sur le serveur.
export const isTemporaryId = (id) => String(id).startsWith('tmp-');

// ==================== AUTH ====================
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// ==================== PARCELLES ====================
export const parcelleService = {
  getAll: () => api.get('/parcelles'),
  getById: (id) => api.get(`/parcelles/${id}`),
  create: (data) => api.post('/parcelles', data),
  update: (id, data) => api.put(`/parcelles/${id}`, data),
  delete: (id) => api.delete(`/parcelles/${id}`),
  getRentabilite: (id) => api.get(`/parcelles/${id}/rentabilite`),
};

// ==================== CULTURES ====================
export const cultureService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/cultures`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/cultures`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/cultures/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/cultures/${id}`),
};

// ==================== INTERVENTIONS ====================
export const interventionService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/interventions`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/interventions`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/interventions/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/interventions/${id}`),
};

// ==================== RECOLTES ====================
export const recolteService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/recoltes`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/recoltes`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/recoltes/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/recoltes/${id}`),
};

// ==================== DEPENSES ====================
export const depenseService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/depenses`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/depenses`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/depenses/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/depenses/${id}`),
};

// ==================== METEO ====================
export const meteoService = {
  getCurrent: (parcelleId) => api.get(`/meteo/${parcelleId}/current`),
  getForecast: (parcelleId) => api.get(`/meteo/${parcelleId}/forecast`),
  getParcelleAlerts: (parcelleId) => api.get(`/meteo/${parcelleId}/alerts`),
  getAlerts: () => api.get('/meteo/alerts/all'),
  getAlertHistory: () => api.get('/meteo/alerts/history'),
};

// ==================== DASHBOARD ====================
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getRecoltesEvolution: () => api.get('/dashboard/recoltes-evolution'),
  getDepensesRepartition: () => api.get('/dashboard/depenses-repartition'),
  getRentabiliteParcelles: () => api.get('/dashboard/rentabilite-parcelles'),
  getRecentActivity: () => api.get('/dashboard/recent-activity'),
};

// ==================== ADMIN ====================
export const adminService = {
  getUsers: () => api.get('/admin/users'),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getStats: () => api.get('/admin/stats'),
};

// ==================== EXPORT ====================
export const exportService = {
  rentabiliteCSV: () => api.get('/export/rentabilite-csv', { responseType: 'blob' }),
  interventionsCSV: () => api.get('/export/interventions-csv', { responseType: 'blob' }),
};

export default api;

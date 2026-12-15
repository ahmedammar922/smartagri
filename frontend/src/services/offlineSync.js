// ==================== MODE HORS LIGNE (CDC F10) ====================
// Pont entre l'application et le Service Worker Workbox (src/sw.js), qui :
//  - sert les données de l'API depuis son cache quand le réseau manque ;
//  - met en file les créations / modifications / suppressions faites hors ligne
//    et les rejoue automatiquement à la reconnexion (Background Sync).
// Ce module affiche le nombre de saisies en attente, déclenche la synchronisation
// et prévient les pages quand les données ont changé.
import toast from 'react-hot-toast';
import api from './api';

export const DATA_CHANGED = 'smartagri:data-changed';
export const API_CACHE = 'smartagri-api';

const WARM_KEY = 'smartagri_cache_warm';
const WARM_INTERVAL = 10 * 60 * 1000; // 10 minutes
const RETRY_INTERVAL = 60 * 1000;

let pending = 0;
const listeners = new Set();

function setPending(value) {
  pending = value;
  listeners.forEach((listener) => listener(value));
}

// Abonnement au nombre de saisies en attente ; renvoie la fonction de désabonnement.
export function subscribePending(listener) {
  listeners.add(listener);
  listener(pending);
  return () => listeners.delete(listener);
}

const hasServiceWorker = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

async function activeWorker() {
  if (!hasServiceWorker()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration?.active || null;
}

export async function refreshPendingCount() {
  const worker = await activeWorker();
  if (!worker) return pending;
  const count = await new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(pending), 3000);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      resolve(event.data?.pending ?? 0);
    };
    worker.postMessage({ type: 'GET_PENDING_COUNT' }, [channel.port2]);
  });
  setPending(count);
  return count;
}

// Demande au Service Worker de rejouer tout de suite les saisies en attente.
export async function syncNow() {
  const worker = await activeWorker();
  worker?.postMessage({ type: 'REPLAY_QUEUE' });
  return Boolean(worker);
}

// À la déconnexion : les données consultables hors ligne ne doivent pas rester
// visibles par la personne suivante sur le même appareil.
export async function clearOfflineData() {
  localStorage.removeItem(WARM_KEY);
  if (typeof caches !== 'undefined') await caches.delete(API_CACHE).catch(() => {});
}

function plural(count, singular, pluralForm) {
  return count > 1 ? pluralForm : singular;
}

function onWorkerMessage(event) {
  const data = event.data || {};
  if (data.type === 'QUEUE_UPDATED') {
    setPending(data.pending ?? 0);
  } else if (data.type === 'SYNC_COMPLETE') {
    setPending(data.pending ?? 0);
    if (data.sent > 0) {
      toast.success(
        `${data.sent} ${plural(data.sent, 'saisie hors ligne synchronisée', 'saisies hors ligne synchronisées')}.`
      );
    }
    (data.rejected || []).forEach((item) => {
      const detail = item.message ? ` : ${item.message}` : ` (erreur ${item.status})`;
      toast.error(`Une saisie hors ligne a été refusée par le serveur${detail}`, { duration: 6000 });
    });
    window.dispatchEvent(new Event(DATA_CHANGED));
  }
}

let started = false;

export function initOfflineSync() {
  if (started || !hasServiceWorker()) return;
  started = true;

  navigator.serviceWorker.addEventListener('message', onWorkerMessage);
  navigator.serviceWorker.startMessages?.();
  navigator.serviceWorker.addEventListener('controllerchange', () => refreshPendingCount());

  // Synchronisation automatique à la reconnexion…
  window.addEventListener('online', () => syncNow());
  // …au démarrage, puis régulièrement tant qu'il reste des saisies (serveur
  // redevenu joignable sans changement d'état du réseau, navigateur sans Background Sync).
  refreshPendingCount().then((count) => {
    if (count > 0 && navigator.onLine) syncNow();
  });
  setInterval(() => {
    if (pending > 0 && navigator.onLine) syncNow();
  }, RETRY_INTERVAL);
}

// Précharge les données de chaque parcelle pour qu'elles restent consultables
// hors ligne, même si la page n'a pas été ouverte (au plus toutes les 10 minutes).
export async function warmOfflineCache(userId, { force = false } = {}) {
  if (!hasServiceWorker() || !navigator.onLine || !navigator.serviceWorker.controller) return;
  let last = null;
  try {
    last = JSON.parse(localStorage.getItem(WARM_KEY) || 'null');
  } catch {
    last = null;
  }
  if (!force && last?.userId === userId && Date.now() - last.at < WARM_INTERVAL) return;
  localStorage.setItem(WARM_KEY, JSON.stringify({ userId, at: Date.now() }));

  try {
    const [{ data: parcelles }] = await Promise.all([
      api.get('/parcelles'),
      api.get('/dashboard/stats'),
      api.get('/dashboard/recoltes-evolution'),
      api.get('/dashboard/depenses-repartition'),
      api.get('/dashboard/rentabilite-parcelles'),
      api.get('/dashboard/recent-activity'),
    ]);
    for (const parcelle of parcelles) {
      const base = `/parcelles/${parcelle.id}`;
      const urls = [
        base,
        `${base}/cultures`,
        `${base}/interventions`,
        `${base}/recoltes`,
        `${base}/depenses`,
        `${base}/rentabilite`,
      ];
      if (parcelle.latitude != null && parcelle.longitude != null) {
        urls.push(`/meteo/${parcelle.id}/current`, `/meteo/${parcelle.id}/forecast`, `/meteo/${parcelle.id}/alerts`);
      }
      await Promise.allSettled(urls.map((url) => api.get(url)));
    }
  } catch {
    // Hors ligne ou serveur indisponible : nouvel essai au prochain passage.
  }
}

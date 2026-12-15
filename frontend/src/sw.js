// Service Worker SmartAgri, construit avec Workbox (CDC F10, §4.3 et §5).
// - L'application est précachée : elle s'ouvre et se recharge sans réseau.
// - Consultation hors ligne : les réponses GET de l'API sont mises en cache (réseau d'abord).
// - Saisie hors ligne : les créations, modifications et suppressions sont mises en file
//   (Workbox Background Sync) puis rejouées automatiquement à la reconnexion.
import { clientsClaim } from 'workbox-core';
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  matchPrecache,
} from 'workbox-precaching';
import { registerRoute, NavigationRoute, setCatchHandler } from 'workbox-routing';
import { NetworkFirst, StaleWhileRevalidate, CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { Queue } from 'workbox-background-sync';

self.__WB_DISABLE_DEV_LOGS = true;

const API_CACHE = 'smartagri-api';
const QUEUE_NAME = 'smartagri-mutations';
const MUTATIONS = ['POST', 'PUT', 'DELETE'];
const QUEUED_MESSAGE =
  "Connexion indisponible : l'action est enregistrée et sera synchronisée dès le retour du réseau.";

clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('activate', (event) => {
  // Cache de l'ancien Service Worker écrit à la main (public/sw.js).
  event.waitUntil(caches.delete('smartagri-v2'));
});

// ==================== Navigation ====================
// Toute URL de l'application (ex. /parcelles/3) renvoie index.html, même hors ligne.
let navigationHandler;
try {
  navigationHandler = createHandlerBoundToURL('index.html');
} catch {
  // index.html n'est pas toujours précaché en développement.
  navigationHandler = new NetworkFirst({ cacheName: 'smartagri-pages', networkTimeoutSeconds: 4 });
}
registerRoute(new NavigationRoute(navigationHandler, { denylist: [/^\/api\//, /^\/models\//] }));

// ==================== API : consultation hors ligne ====================
const isApi = (url) => url.pathname.startsWith('/api/');

registerRoute(
  ({ url, request }) =>
    request.method === 'GET' && isApi(url) && !url.pathname.startsWith('/api/export/'),
  new NetworkFirst({
    cacheName: API_CACHE,
    networkTimeoutSeconds: 5,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 }),
    ],
  }),
);

// ==================== API : saisie hors ligne ====================
const queue = new Queue(QUEUE_NAME, {
  maxRetentionTime: 7 * 24 * 60, // minutes : une saisie hors ligne est gardée 7 jours
  onSync: () => replayQueue(),
});

const jsonResponse = (status, data) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

async function readJson(source) {
  try {
    return await source.json();
  } catch {
    return {};
  }
}

async function broadcast(message) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  clients.forEach((client) => client.postMessage(message));
}

const notifyPending = async () => broadcast({ type: 'QUEUE_UPDATED', pending: await queue.size() });

// Ressources touchées par une requête : la liste concernée et, pour PUT/DELETE, l'élément.
// POST /api/parcelles/3/interventions    -> liste /api/parcelles/3/interventions
// PUT  /api/parcelles/3/interventions/12 -> liste /api/parcelles/3/interventions, élément 12
function target(method, url) {
  const path = url.pathname.replace(/\/+$/, '');
  if (method === 'POST') return { listUrl: url.origin + path, itemUrl: null, itemId: null };
  const cut = path.lastIndexOf('/');
  return { listUrl: url.origin + path.slice(0, cut), itemUrl: url.origin + path, itemId: path.slice(cut + 1) };
}

async function updateCachedJson(cache, url, update) {
  const keys = await cache.keys(url, { ignoreVary: true });
  for (const key of keys) {
    const cached = await cache.match(key, { ignoreVary: true });
    if (!cached) continue;
    const next = update(await readJson(cached.clone()));
    if (next === undefined) continue;
    const headers = new Headers(cached.headers);
    headers.delete('content-length');
    await cache.put(key, new Response(JSON.stringify(next), { status: 200, headers }));
  }
}

// Applique la saisie hors ligne aux données en cache : les pages l'affichent aussitôt,
// marquée "_pending", jusqu'à la synchronisation.
async function applyToCache(method, url, body) {
  const cache = await caches.open(API_CACHE);
  const { listUrl, itemUrl, itemId } = target(method, url);

  await updateCachedJson(cache, listUrl, (list) => {
    if (!Array.isArray(list)) return undefined;
    if (method === 'POST') return [{ ...body, id: `tmp-${Date.now()}`, _pending: true }, ...list];
    if (method === 'PUT') {
      return list.map((item) => (String(item.id) === itemId ? { ...item, ...body, _pending: true } : item));
    }
    return list.filter((item) => String(item.id) !== itemId);
  });

  if (method === 'PUT' && itemUrl) {
    await updateCachedJson(cache, itemUrl, (item) =>
      item && !Array.isArray(item) ? { ...item, ...body, _pending: true } : undefined,
    );
  }
}

async function handleMutation({ request }) {
  const copy = request.clone();
  // Les saisies hors ligne encore en attente passent d'abord, pour garder l'ordre.
  if (await queue.size()) await replayQueue().catch(() => {});
  try {
    return await fetch(request);
  } catch {
    // Pas de réseau (ou serveur injoignable) : on garde la requête pour plus tard.
    const url = new URL(copy.url);
    const body = copy.method === 'DELETE' ? {} : await readJson(copy.clone());
    await queue.pushRequest({ request: copy, metadata: { method: copy.method, path: url.pathname } });
    await applyToCache(copy.method, url, body);
    await notifyPending();
    return jsonResponse(202, { queued: true, message: QUEUED_MESSAGE });
  }
}

const isQueueable = ({ url, request }) =>
  MUTATIONS.includes(request.method) && url.pathname.startsWith('/api/parcelles');

MUTATIONS.forEach((method) => registerRoute(isQueueable, handleMutation, method));

// Après synchronisation, on recharge depuis le serveur les listes touchées
// pour remplacer les éléments provisoires du cache.
async function refreshCache(urls, authorization) {
  const cache = await caches.open(API_CACHE);
  await Promise.all(
    [...urls].map(async (url) => {
      try {
        const response = await fetch(url, { headers: authorization ? { Authorization: authorization } : {} });
        if (response.status === 200) await cache.put(url, response);
        else await cache.delete(url, { ignoreVary: true });
      } catch {
        // La page rechargera ses données elle-même.
      }
    }),
  );
}

async function readMessage(response) {
  const data = await readJson(response);
  return data.message || '';
}

async function doReplay() {
  let sent = 0;
  let failure = null;
  let authorization = null;
  const rejected = [];
  const touched = new Set();

  let entry = await queue.shiftRequest();
  while (entry) {
    let response = null;
    try {
      response = await fetch(entry.request.clone());
    } catch (error) {
      failure = error;
    }
    if (failure || response.status >= 500) {
      // Toujours hors ligne ou serveur en erreur : on remet la requête en tête de file.
      await queue.unshiftRequest(entry);
      failure = failure || new Error(`Erreur serveur (${response.status})`);
      break;
    }

    const method = entry.metadata?.method || entry.request.method;
    const url = new URL(entry.request.url);
    const { listUrl, itemUrl } = target(method, url);
    touched.add(listUrl);
    if (method === 'PUT' && itemUrl) touched.add(itemUrl);
    touched.add(`${url.origin}/api/parcelles`);
    authorization = entry.request.headers.get('Authorization') || authorization;

    if (response.ok) sent += 1;
    else rejected.push({ method, path: url.pathname, status: response.status, message: await readMessage(response) });

    entry = await queue.shiftRequest();
  }

  if (touched.size) await refreshCache(touched, authorization);
  const pending = await queue.size();
  if (sent || rejected.length) await broadcast({ type: 'SYNC_COMPLETE', sent, rejected, pending });
  await broadcast({ type: 'QUEUE_UPDATED', pending });
  if (failure) throw failure; // Background Sync réessaiera plus tard
}

let replaying = null;
function replayQueue() {
  if (!replaying) replaying = doReplay().finally(() => { replaying = null; });
  return replaying;
}

// ==================== Autres ressources ====================
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({ cacheName: 'google-fonts-stylesheets' }),
);
registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'google-fonts-webfonts',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 }),
    ],
  }),
);

// Fichiers de l'application non précachés (utile surtout en développement).
// Le modèle 3D de la page d'accueil (/models, 34 Mo) n'est jamais mis en cache.
registerRoute(
  ({ url, request, sameOrigin }) =>
    sameOrigin &&
    !url.pathname.startsWith('/models/') &&
    ['script', 'style', 'image', 'font', 'manifest'].includes(request.destination),
  new NetworkFirst({
    cacheName: 'smartagri-assets',
    networkTimeoutSeconds: 4,
    plugins: [new ExpirationPlugin({ maxEntries: 300 })],
  }),
);

setCatchHandler(async ({ request }) => {
  if (request.destination === 'document') {
    return (await matchPrecache('index.html')) || Response.error();
  }
  return Response.error();
});

// ==================== Messages de l'application ====================
self.addEventListener('message', (event) => {
  const { type } = event.data || {};
  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (type === 'REPLAY_QUEUE') {
    event.waitUntil(replayQueue().catch(() => {}));
  } else if (type === 'GET_PENDING_COUNT') {
    event.waitUntil(queue.size().then((pending) => event.ports[0]?.postMessage({ pending })));
  }
});

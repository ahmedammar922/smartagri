// Choix de l'emplacement d'une parcelle sur une carte (Leaflet ; fonds Esri et OpenStreetMap, sans clé API).
// Chargé à la demande par le formulaire des parcelles : Leaflet n'alourdit pas le reste de l'application.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LuX, LuSearch, LuLocateFixed, LuCheck, LuWifiOff, LuMapPin } from 'react-icons/lu';
import toast from 'react-hot-toast';
import {
  VUE_TUNISIE,
  formatCoord,
  wrapLongitude,
  positionActuelle,
  messageGeolocalisation,
} from '../utils/geo';

const MAX_ZOOM = 19;
const ZOOM_PARCELLE = 17;

const FONDS = {
  satellite: {
    label: 'Satellite',
    couches: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        options: { maxNativeZoom: 18, attribution: 'Imagerie &copy; Esri &mdash; Maxar, Earthstar Geographics' },
      },
      {
        // Noms des villes et des routes par-dessus l'image satellite
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        options: { maxNativeZoom: 18, zIndex: 2, attribution: 'Noms de lieux &copy; Esri' },
      },
    ],
  },
  plan: {
    label: 'Plan',
    couches: [
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        options: {
          maxNativeZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>',
        },
      },
    ],
  },
};

// Recherche de lieux (OpenStreetMap Nominatim) : une requête par recherche validée, jamais à la frappe.
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const VIEWBOX_TUNISIE = '7.4,37.6,11.8,30.1'; // les lieux tunisiens sont proposés en premier

const repere = L.divIcon({
  className: 'sa-map-pin',
  html: `<svg width="32" height="42" viewBox="0 0 32 42" aria-hidden="true" style="filter:drop-shadow(0 2px 3px rgba(15,23,42,.35))">
    <path d="M16 1.5C8.3 1.5 2.5 7.4 2.5 15c0 9.6 11.9 23.4 12.4 24a1.5 1.5 0 0 0 2.2 0c.5-.6 12.4-14.4 12.4-24C29.5 7.4 23.7 1.5 16 1.5z" fill="#166534" stroke="#fff" stroke-width="2"/>
    <circle cx="16" cy="15" r="5.2" fill="#fff"/></svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 40],
});

export default function MapPicker({ initial = null, autres = [], onConfirm, onClose }) {
  const panelRef = useRef(null);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const depart = useRef({ initial, autres }); // vue de départ : lue une seule fois
  const [point, setPoint] = useState(initial);
  const [fond, setFond] = useState('satellite');
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null); // null : pas de liste ouverte
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  // Place (ou déplace) le repère. La longitude enregistrée reste dans [-180, 180].
  const placer = useCallback((latlng) => {
    const map = mapRef.current;
    if (!map) return;
    if (markerRef.current) {
      markerRef.current.setLatLng(latlng);
    } else {
      markerRef.current = L.marker(latlng, {
        icon: repere,
        draggable: true,
        autoPan: true,
        title: 'Emplacement de la parcelle (faites glisser pour ajuster)',
      })
        .on('dragend', (event) => {
          const position = event.target.getLatLng();
          setPoint({ lat: position.lat, lng: wrapLongitude(position.lng) });
        })
        .addTo(map);
    }
    setPoint({ lat: latlng.lat, lng: wrapLongitude(latlng.lng) });
  }, []);

  // Création de la carte, une seule fois
  useEffect(() => {
    const { initial: start, autres: others } = depart.current;
    const map = L.map(containerRef.current, { maxZoom: MAX_ZOOM, worldCopyJump: true });
    mapRef.current = map;

    // Les autres parcelles de l'agriculteur, pour se repérer
    others.forEach(({ nom, point: p }) => {
      L.circleMarker([p.lat, p.lng], {
        radius: 7,
        weight: 2,
        color: '#ffffff',
        fillColor: '#d97706',
        fillOpacity: 1,
        bubblingMouseEvents: false,
      })
        .bindTooltip(nom, { direction: 'top', offset: [0, -8] })
        .addTo(map);
    });

    if (start) {
      map.setView([start.lat, start.lng], ZOOM_PARCELLE);
      placer(start);
    } else if (others.length) {
      map.fitBounds(others.map(({ point: p }) => [p.lat, p.lng]), { padding: [60, 60], maxZoom: 13 });
    } else {
      map.setView(VUE_TUNISIE.center, VUE_TUNISIE.zoom);
    }

    map.on('click', (event) => {
      setResults(null);
      placer(event.latlng);
    });
    const frame = requestAnimationFrame(() => map.invalidateSize());
    panelRef.current?.focus();

    return () => {
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [placer]);

  // Fond de carte : satellite ou plan
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const group = L.layerGroup(
      FONDS[fond].couches.map(({ url, options }) => L.tileLayer(url, { maxZoom: MAX_ZOOM, ...options }))
    ).addTo(map);
    return () => {
      group.remove();
    };
  }, [fond]);

  // Les fonds de carte viennent d'Internet : on prévient quand la connexion manque.
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  // Échap ferme la liste des résultats, puis la carte
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      if (results) setResults(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [results, onClose]);

  const allerA = (lieu) => {
    setResults(null);
    const map = mapRef.current;
    if (!map) return;
    const [sud, nord, ouest, est] = (lieu.boundingbox || []).map(Number);
    if ([sud, nord, ouest, est].every(Number.isFinite)) {
      map.fitBounds([[sud, ouest], [nord, est]], { maxZoom: 16 });
    } else {
      map.setView([Number(lieu.lat), Number(lieu.lon)], 15);
    }
  };

  const rechercher = async (event) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2 || searching) return;
    setSearching(true);
    try {
      const params = new URLSearchParams({
        q,
        format: 'jsonv2',
        limit: '5',
        'accept-language': 'fr',
        viewbox: VIEWBOX_TUNISIE,
      });
      const response = await fetch(`${NOMINATIM}?${params}`);
      if (!response.ok) throw new Error(`Nominatim ${response.status}`);
      const lieux = await response.json();
      if (lieux.length === 1) allerA(lieux[0]);
      else setResults(lieux);
    } catch {
      toast.error('Recherche indisponible pour le moment : déplacez la carte à la main.');
    } finally {
      setSearching(false);
    }
  };

  const allerMaPosition = async () => {
    setLocating(true);
    try {
      const position = await positionActuelle();
      mapRef.current?.setView([position.lat, position.lng], ZOOM_PARCELLE);
      placer(position);
    } catch (error) {
      toast.error(messageGeolocalisation(error));
    } finally {
      setLocating(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 p-3 sm:p-6">
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-picker-title"
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl h-full max-h-[780px] flex flex-col overflow-hidden outline-none"
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div>
            <h2 id="map-picker-title" className="font-display text-lg font-bold text-slate-900">
              Emplacement de la parcelle
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cliquez sur votre parcelle pour placer le repère, puis faites-le glisser pour l'ajuster.
              {autres.length > 0 && ' Les points orange sont vos autres parcelles.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer la carte"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 px-5 pb-3">
          <form onSubmit={rechercher} role="search" className="relative flex-1">
            <LuSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={!online}
              placeholder="Ville, village, lieu-dit…"
              aria-label="Rechercher un lieu"
              className="w-full pl-9 pr-28 py-2 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={!online || searching || query.trim().length < 2}
              className="absolute right-1 top-1 bottom-1 px-3 rounded-md bg-[#166534] hover:bg-[#15803D] disabled:opacity-50 text-white text-xs font-semibold"
            >
              {searching ? 'Recherche…' : 'Rechercher'}
            </button>
            {results && (
              <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                {results.length === 0 ? (
                  <p className="px-3 py-2.5 text-sm text-slate-500">Aucun lieu trouvé. Essayez un autre nom.</p>
                ) : (
                  <ul>
                    {results.map((lieu) => (
                      <li key={lieu.place_id}>
                        <button
                          type="button"
                          onClick={() => allerA(lieu)}
                          className="w-full text-left px-3 py-2 hover:bg-[#F0FDF4] focus:bg-[#F0FDF4] outline-none"
                        >
                          <span className="block text-sm font-medium text-slate-800">
                            {lieu.name || lieu.display_name.split(',')[0]}
                          </span>
                          <span className="block text-xs text-slate-500 truncate">{lieu.display_name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>
          <div className="flex gap-2">
            <div role="group" aria-label="Fond de carte" className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {Object.entries(FONDS).map(([cle, { label }]) => (
                <button
                  key={cle}
                  type="button"
                  aria-pressed={fond === cle}
                  onClick={() => setFond(cle)}
                  className={`px-3 rounded-md text-xs font-semibold transition-colors ${
                    fond === cle ? 'bg-white text-[#166534] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={allerMaPosition}
              disabled={locating}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#166534] hover:bg-[#F0FDF4] disabled:opacity-50 whitespace-nowrap"
            >
              <LuLocateFixed className="w-3.5 h-3.5" />
              {locating ? 'Localisation…' : 'Ma position'}
            </button>
          </div>
        </div>

        <div className="relative flex-1 min-h-[240px] border-y border-slate-200">
          <div ref={containerRef} className="absolute inset-0 isolate" />
          {!online && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/55 p-6 text-center">
              <div className="max-w-sm rounded-xl bg-white p-5 shadow-xl">
                <LuWifiOff className="w-6 h-6 text-slate-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-900">Carte indisponible hors ligne</p>
                <p className="text-xs text-slate-500 mt-1">
                  « Ma position » fonctionne quand même grâce au GPS. Vous pouvez aussi saisir les coordonnées
                  dans le formulaire.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3">
          <p className="flex-1 flex items-center gap-2 text-xs text-slate-600" aria-live="polite">
            <LuMapPin className="w-4 h-4 text-[#166534] shrink-0" />
            {point ? (
              <span className="tabular-nums">
                Latitude <b className="font-semibold text-slate-900">{formatCoord(point.lat)}</b> · Longitude{' '}
                <b className="font-semibold text-slate-900">{formatCoord(point.lng)}</b>
              </span>
            ) : (
              <span>Aucun emplacement choisi pour l'instant.</span>
            )}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-all text-sm"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => point && onConfirm(point)}
              disabled={!point}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#166534] hover:bg-[#15803D] disabled:opacity-50 text-white font-semibold rounded-lg transition-all text-sm"
            >
              <LuCheck className="w-4 h-4" />
              Valider cet emplacement
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

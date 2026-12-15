// Coordonnées GPS des parcelles : fonctions partagées par le formulaire et la carte.

// Vue de départ de la carte quand aucune coordonnée n'est connue : toute la Tunisie.
export const VUE_TUNISIE = { center: [34.0, 9.6], zoom: 6 };

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

// Point { lat, lng } à partir des champs du formulaire, ou null s'il est incomplet ou invalide.
export function toLatLng(latitude, longitude) {
  if (isBlank(latitude) || isBlank(longitude)) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

// Ramène une longitude dans [-180, 180] : sur la carte, on peut faire le tour du monde.
export function wrapLongitude(lng) {
  if (lng >= -180 && lng <= 180) return lng;
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

// Valeur écrite dans le formulaire : 6 décimales, soit une précision d'environ 10 cm.
export const formatCoord = (value) => Number(value).toFixed(6);

// Parcelles géolocalisées, affichées en repère sur la carte (sauf celle qu'on modifie).
export function parcellesGeolocalisees(parcelles, exceptId = null) {
  return (parcelles || [])
    .filter((p) => exceptId === null || String(p.id) !== String(exceptId))
    .map((p) => ({ id: p.id, nom: p.nom, point: toLatLng(p.latitude, p.longitude) }))
    .filter((p) => p.point !== null);
}

// Message à afficher quand la géolocalisation du navigateur échoue.
export function messageGeolocalisation(error) {
  if (error?.code === 'unsupported') return "La géolocalisation n'est pas disponible sur cet appareil.";
  if (error?.code === 1) return "Autorisez l'accès à votre position pour utiliser cette fonction.";
  return 'Position introuvable : saisissez les coordonnées manuellement.';
}

// Position actuelle de l'appareil (GPS). Fonctionne aussi sans connexion Internet.
export function positionActuelle() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject({ code: 'unsupported' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

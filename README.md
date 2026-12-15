# SmartAgri — Carnet Numérique de l'Agriculteur 🌱

Application web progressive (PWA) pour la gestion numérique des exploitations agricoles.

**Module** : TP Développement Web Dynamique  
**Établissement** : ENET'Com — 2e année IDSD  
**Équipe** : Ahmed Ammar & Edam Abid & Ahmed Ammar

---

## 📋 Fonctionnalités

- ✅ **Authentification** (inscription, connexion, JWT, mots de passe hachés avec bcrypt)
- ✅ **Gestion des parcelles** (CRUD, géolocalisation GPS, choix de l'emplacement sur une carte satellite ou plan, type de sol, recherche et filtres)
- ✅ **Suivi des cultures** (semis, récolte prévue, statut, historique des cultures passées)
- ✅ **Enregistrement des interventions** (arrosage, taille, labour, traitement phytosanitaire… une icône par type, recherche et filtres)
- ✅ **Suivi des récoltes** (quantité, date, qualité, prix)
- ✅ **Gestion des dépenses** (intrants, main d'œuvre, matériel…)
- ✅ **Calcul de rentabilité** automatique par parcelle (marge nette = revenus − dépenses)
- ✅ **Alertes météo** automatiques par parcelle (gel, canicule, pluie via OpenWeatherMap, réponses mises en cache 30 min)
- ✅ **Tableau de bord** avec graphiques (Recharts), alertes en cours et résumé des parcelles
- ✅ **Export CSV** (rentabilité par parcelle, interventions)
- ✅ **Mode hors ligne** (PWA, Service Worker Workbox) : consultation et saisie sans réseau, synchronisation automatique au retour de la connexion
- ✅ **Administration** des comptes (rôles Agriculteur et Administrateur)
- ✅ **Validation** des formulaires côté client et côté serveur, protection contre les injections SQL et le XSS
- ✅ **Design responsive** (mobile, tablette, desktop)

## 🛠️ Technologies

| Catégorie | Technologie |
|-----------|------------|
| Frontend | React.js + Tailwind CSS (Vite) |
| Backend | Node.js + Express.js |
| Base de données | PostgreSQL |
| Auth | JWT (JSON Web Token) + bcrypt |
| Validation | express-validator (serveur), mêmes règles côté client |
| API externe | OpenWeatherMap |
| Graphiques | Recharts |
| Carte | Leaflet (fonds Esri satellite et OpenStreetMap, recherche de lieux Nominatim, sans clé API) |
| PWA | Service Workers + Workbox (vite-plugin-pwa) |
| Tests | Jest + Supertest (backend), Vitest + Testing Library (frontend) |
| Version Control | Git & GitHub |

## 🚀 Installation

### Prérequis

- Node.js 22.12+ (Vite 8 et Vitest 5 ne fonctionnent pas avec Node 18)
- PostgreSQL 14+
- npm
- Une clé API OpenWeatherMap (gratuite) pour la météo et les alertes

### 1. Cloner le projet

```bash
git clone https://github.com/ahmedammar922/smartagri.git
cd smartagri
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Modifier .env : paramètres PostgreSQL, JWT_SECRET et clé API OpenWeatherMap
npm install
```

Créer la base de données PostgreSQL, en UTF8 (accents, emojis des alertes) :
```sql
CREATE DATABASE smartagri ENCODING 'UTF8' TEMPLATE template0;
```

Initialiser les tables :
```bash
npm run db:init
```

Si `ADMIN_EMAIL` et `ADMIN_PASSWORD` sont définis dans `.env`, `db:init` crée aussi le premier administrateur. Sinon :
```bash
npm run admin:create -- admin@exemple.tn MotDePasse "Nom Prénom"
```
Si le compte existe déjà, il devient administrateur et garde son mot de passe.

Lancer le serveur :
```bash
npm run dev
```

Le backend sera accessible sur `http://localhost:5000` (vérification : `GET /api/health`).

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Le frontend sera accessible sur `http://localhost:3000`

Il appelle l'API sur `http://localhost:5000/api`. Pour une autre adresse, définir `VITE_API_URL` dans `frontend/.env` (par exemple `VITE_API_URL=https://api.mon-domaine.tn/api`). Le backend accepte par défaut les origines `localhost:3000`, `5173` et `4173` ; en déploiement, lister les origines autorisées dans `CORS_ORIGINS` (`backend/.env`).

### 4. Mode hors ligne (PWA)

Le Service Worker (`frontend/src/sw.js`, Workbox) est actif dès `npm run dev`. Pour tester comme en production :

```bash
cd frontend
npm run build
npm run preview   # http://localhost:4173
```

- Après la connexion, les données de l'utilisateur sont préchargées : parcelles, tableau de bord, météo. Elles restent consultables sans réseau.
- Une saisie faite hors ligne (parcelle, culture, intervention, récolte, dépense) est mise en file d'attente ; un badge l'indique jusqu'à la synchronisation.
- Au retour du réseau, la file est envoyée automatiquement. Le bouton « Synchroniser » de l'en-tête permet aussi de l'envoyer tout de suite.
- Les données en cache sont effacées à la déconnexion.

### 5. Tests

Backend (Jest + Supertest), avec un serveur PostgreSQL :
```bash
cd backend
npm test
```
La base `DB_NAME_TEST` (`smartagri_test` par défaut) est créée automatiquement et vidée à chaque test : son nom doit se terminer par `_test`.

Frontend (Vitest) :
```bash
cd frontend
npm test
npm run lint
```

## 📡 API Endpoints

Toutes les routes, sauf `register`, `login` et `health`, demandent l'en-tête `Authorization: Bearer <token>`. Chaque utilisateur n'accède qu'à ses propres données.

### Auth
- `POST /api/auth/register` — Inscription
- `POST /api/auth/login` — Connexion
- `GET /api/auth/profile` — Profil (auth)
- `PUT /api/auth/profile` — Modifier profil (auth)

### Parcelles
- `GET /api/parcelles` — Liste des parcelles
- `GET /api/parcelles/:id` — Détail parcelle
- `POST /api/parcelles` — Créer parcelle
- `PUT /api/parcelles/:id` — Modifier parcelle
- `DELETE /api/parcelles/:id` — Supprimer parcelle
- `GET /api/parcelles/:id/rentabilite` — Rentabilité

### Cultures / Interventions / Récoltes / Dépenses
- `GET/POST /api/parcelles/:id/cultures`
- `GET/POST /api/parcelles/:id/interventions`
- `GET/POST /api/parcelles/:id/recoltes`
- `GET/POST /api/parcelles/:id/depenses`
- `PUT/DELETE` avec `/:itemId`

### Météo
- `GET /api/meteo/:parcelleId/current` — Météo actuelle
- `GET /api/meteo/:parcelleId/forecast` — Prévisions 5 jours
- `GET /api/meteo/:parcelleId/alerts` — Alertes de la parcelle (gel, canicule, pluie)
- `GET /api/meteo/alerts/all` — Alertes toutes parcelles
- `GET /api/meteo/alerts/history` — Historique des alertes

### Dashboard
- `GET /api/dashboard/stats`
- `GET /api/dashboard/recoltes-evolution`
- `GET /api/dashboard/depenses-repartition`
- `GET /api/dashboard/rentabilite-parcelles`
- `GET /api/dashboard/recent-activity`

### Export
- `GET /api/export/rentabilite-csv` — Rentabilité par parcelle (CSV)
- `GET /api/export/interventions-csv` — Interventions (CSV)

### Administration (rôle administrateur)
- `GET /api/admin/users` — Liste des utilisateurs
- `PUT /api/admin/users/:id/role` — Changer le rôle
- `DELETE /api/admin/users/:id` — Supprimer un utilisateur
- `GET /api/admin/stats` — Statistiques globales

### Santé
- `GET /api/health` — État du serveur

## 📐 Architecture

```
smartagri/
├── backend/
│   ├── src/
│   │   ├── config/database.js
│   │   ├── constants.js              # types d'intervention, catégories, qualités, rôles
│   │   ├── middleware/               # auth.js (JWT, rôles), sanitize.js (XSS), validate.js
│   │   ├── validators/index.js       # règles express-validator
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── parcelleController.js
│   │   │   ├── parcelleDataController.js
│   │   │   ├── meteoController.js
│   │   │   ├── dashboardController.js
│   │   │   ├── exportController.js
│   │   │   └── adminController.js
│   │   ├── routes/                   # auth, parcelles, meteo, dashboard, export, admin
│   │   ├── services/weatherService.js  # OpenWeatherMap + cache
│   │   ├── utils/                    # csv.js, meteoAlerts.js
│   │   ├── database/                 # init.js, admin.js, createAdmin.js
│   │   └── server.js
│   ├── tests/                        # Jest + Supertest
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/                       # manifest.json, logo.svg, icônes PWA
│   ├── src/
│   │   ├── sw.js                     # Service Worker Workbox (cache, file d'attente hors ligne)
│   │   ├── components/               # Layout, InterventionIcon, WeatherAlert, PwaPrompt…
│   │   ├── constants/                # listes métier, types d'alertes météo
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Parcelles.jsx
│   │   │   ├── ParcelleDetail.jsx
│   │   │   ├── Finances.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── services/                 # api.js, offlineSync.js
│   │   ├── utils/                    # format.js, validation.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 👥 Équipe

| Membre | Responsabilités |
|--------|----------------|
| Edam Abid | Backend : API REST, authentification, gestion BDD |
| Ahmed Ammar | Frontend : interfaces React, tableau de bord, graphiques, API météo, PWA |

---

© 2026 SmartAgri — ENET'Com Sfax

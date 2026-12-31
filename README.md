# Routeo

Plateforme B2B qui met en relation les agences de voyages réceptives et les petits transporteurs
touristiques à Marrakech (transferts aéroport, excursions).

> État : MVP, étape 2. Schéma de données et authentification de l'API ; pas encore de pages web.

## Stack

| Partie          | Technologies                                                  |
| --------------- | ------------------------------------------------------------- |
| `apps/web`      | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3 |
| `apps/api`      | Node.js, Express 5, TypeScript, Prisma 6                      |
| `services/ai`   | Python, FastAPI                                               |
| Base de données | PostgreSQL hébergé (Neon ou Railway)                          |

## Prérequis

- Node.js 22.13 ou plus récent
- Python 3.11 ou plus récent
- Une base PostgreSQL sur [Neon](https://neon.tech) ou [Railway](https://railway.app)

Docker n'est pas nécessaire.

## Lancement en local

1. Installer les dépendances :

   ```sh
   npm install
   npm run setup:ai
   ```

2. Créer les fichiers d'environnement (PowerShell ; sur macOS/Linux, remplacer `copy` par `cp`) :

   ```sh
   copy apps/web/.env.example apps/web/.env.local
   copy apps/api/.env.example apps/api/.env
   copy services/ai/.env.example services/ai/.env
   ```

3. Renseigner `apps/api/.env` :

   - `DATABASE_URL` : la base de développement ;
   - `DATABASE_URL_TEST` : une base réservée aux tests, **vidée à chaque exécution** (une branche
     Neon, ou la même base avec `&schema=test` à la fin de l'URL) ;
   - `JWT_SECRET` : une valeur aléatoire, propre à chaque machine :

     ```sh
     node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
     ```

   Puis créer les tables et les données de test :

   ```sh
   npm run db:deploy
   npm run db:seed
   ```

4. Démarrer les trois services :

   ```sh
   npm run dev
   ```

| Service | Adresse                                                  |
| ------- | -------------------------------------------------------- |
| Web     | http://localhost:3000 (404 tant qu'aucune page n'existe) |
| API     | http://localhost:4000/health                             |
| IA      | http://localhost:8000/health                             |

Ouvrir le web avec `localhost` et non `127.0.0.1` : sinon le cookie de session et CORS ne
fonctionnent pas avec l'API.

## Comptes de test

Créés par `npm run db:seed`. **Réservés au développement** : ces mots de passe sont publics, ne
jamais lancer le seed sur une base de production.

| Rôle         | E-mail                     | Mot de passe            |
| ------------ | -------------------------- | ----------------------- |
| Admin        | `admin@routeo.test`        | `Admin-Routeo-2026`     |
| Agence       | `agence@routeo.test`       | `Agence-Routeo-2026`    |
| Transporteur | `transporteur@routeo.test` | `Transport-Routeo-2026` |
| Chauffeur    | `chauffeur@routeo.test`    | `Chauffeur-Routeo-2026` |

## API d'authentification

| Route                 | Effet                                                          |
| --------------------- | -------------------------------------------------------------- |
| `POST /auth/register` | Crée une agence ou un transporteur et son utilisateur          |
| `POST /auth/login`    | Ouvre une session (cookie `routeo_token`, `httpOnly`, 7 jours) |
| `POST /auth/logout`   | Supprime le cookie                                             |
| `GET /auth/me`        | Retourne l'utilisateur connecté                                |

Exemple de corps pour `register` (`accountType` : `AGENCY` ou `CARRIER`) :

```json
{
  "accountType": "CARRIER",
  "organization": { "name": "Mon Transport", "ice": "001234567000089" },
  "user": {
    "fullName": "Nom Prénom",
    "email": "contact@exemple.ma",
    "password": "8 caractères min"
  }
}
```

`organization` accepte aussi `phone`, `address` et, pour un transporteur, `tourismLicenseNumber`.
Toutes les erreurs ont la forme `{ "error": { "code": "...", "message": "..." } }`.

## Scripts

| Commande              | Effet                                                            |
| --------------------- | ---------------------------------------------------------------- |
| `npm run dev`         | Lance web, API et IA (`dev:web`, `dev:api`, `dev:ai` séparément) |
| `npm run build`       | Construit le web et l'API                                        |
| `npm run lint`        | ESLint sur tout le code TypeScript et JavaScript                 |
| `npm run typecheck`   | Vérification des types                                           |
| `npm test`            | Tests de l'API (`DATABASE_URL_TEST` requis)                      |
| `npm run format`      | Formate avec Prettier                                            |
| `npm run db:validate` | Valide le schéma Prisma (`DATABASE_URL` requis)                  |
| `npm run db:generate` | Régénère le client Prisma                                        |
| `npm run db:migrate`  | Crée et applique une migration (après un changement de schéma)   |
| `npm run db:deploy`   | Applique les migrations existantes                               |
| `npm run db:seed`     | Insère les données de test                                       |

## Structure

```text
.
├── apps/
│   ├── web/              # Interface Next.js
│   │   └── src/app/
│   └── api/              # API Express
│       ├── prisma/       # Schéma, migrations et seed
│       ├── src/          # lib, middlewares, routes, schemas
│       └── tests/
├── services/
│   └── ai/               # Service FastAPI
│       └── app/
├── scripts/              # Outils du monorepo
├── eslint.config.mjs     # ESLint partagé
├── .prettierrc.json      # Prettier partagé
├── tsconfig.base.json    # TypeScript partagé
└── CLAUDE.md             # Contexte et conventions
```

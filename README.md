# Routeo

Plateforme B2B qui met en relation les agences de voyages réceptives et les petits transporteurs
touristiques à Marrakech (transferts aéroport, excursions).

> État : MVP, étape 1 (initialisation du monorepo). Aucune fonctionnalité métier pour l'instant.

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

3. Renseigner `DATABASE_URL` dans `apps/api/.env`, puis créer les tables :

   ```sh
   npm run db:migrate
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

## Scripts

| Commande              | Effet                                                            |
| --------------------- | ---------------------------------------------------------------- |
| `npm run dev`         | Lance web, API et IA (`dev:web`, `dev:api`, `dev:ai` séparément) |
| `npm run build`       | Construit le web et l'API                                        |
| `npm run lint`        | ESLint sur tout le code TypeScript et JavaScript                 |
| `npm run typecheck`   | Vérification des types                                           |
| `npm run format`      | Formate avec Prettier                                            |
| `npm run db:validate` | Valide le schéma Prisma (`DATABASE_URL` requis)                  |
| `npm run db:generate` | Régénère le client Prisma                                        |
| `npm run db:migrate`  | Crée et applique une migration                                   |

## Structure

```text
.
├── apps/
│   ├── web/              # Interface Next.js
│   │   └── src/app/
│   └── api/              # API Express
│       ├── prisma/       # Schéma et migrations
│       └── src/
├── services/
│   └── ai/               # Service FastAPI
│       └── app/
├── scripts/              # Outils du monorepo
├── eslint.config.mjs     # ESLint partagé
├── .prettierrc.json      # Prettier partagé
├── tsconfig.base.json    # TypeScript partagé
└── CLAUDE.md             # Contexte et conventions
```

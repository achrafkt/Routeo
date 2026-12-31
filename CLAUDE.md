# Routeo

## Contexte

Plateforme B2B reliant les agences de voyages réceptives et les petits transporteurs touristiques à
Marrakech (transferts aéroport, excursions). MVP développé à trois.

Cycle de vie d'une mission : `DRAFT` → `PUBLISHED` (par l'agence) → `ACCEPTED` (par un transporteur)
→ `ASSIGNED` (véhicule et chauffeur) → `IN_PROGRESS` → `DONE`. `CANCELLED` est la sortie
d'annulation.

## Architecture

- `apps/web` : Next.js 16 (App Router), React 19, Tailwind CSS 3. Ne parle qu'à l'API, jamais à la base.
- `apps/api` : Express 5 + Prisma 6 (rester en 6 : la 7 change la configuration). Seul service qui accède à PostgreSQL.
- `services/ai` : FastAPI. Pour l'instant, seulement `/health`. Hors workspaces npm.
- Base : PostgreSQL hébergé, via `DATABASE_URL`. **Pas de Docker** (problèmes sur Windows).

Modèle de données : `apps/api/prisma/schema.prisma`.

API (`apps/api/src`) : `routes/`, `middlewares/` (`requireAuth`, `requireRole`), `lib/` (client Prisma
unique, session, erreurs, configuration), `schemas/` (zod). `app.ts` construit l'application,
`index.ts` l'écoute.

- Session : JWT dans un cookie `httpOnly`, `SameSite=Lax`. Déconnexion = suppression du cookie (pas
  de révocation côté serveur).
- Toute entrée est validée par zod. Toute erreur sort en `{ error: { code, message } }` : lever une
  `ApiError`, message en français.
- Ne jamais renvoyer `passwordHash` (utiliser un `select` explicite).
- Le rôle `ADMIN` ne s'obtient pas par l'inscription.
- Un transporteur est créé avec `isVerified = false`.

**`MissionEvent` : chaque changement de statut d'une mission crée un événement** (statut, auteur,
note), y compris la création en `DRAFT`, dans la même transaction que la mise à jour de la mission.

- `User.role` : `AGENCY` (lié à `agencyId`), `CARRIER` (lié à `carrierId`), `DRIVER` (lié à un
  `Driver`), `ADMIN`.
- Règles à faire respecter dans l'API (le schéma ne les garantit pas) :
  - le rôle d'un utilisateur correspond à son rattachement ;
  - le véhicule et le chauffeur d'une mission appartiennent à son transporteur ;
  - on n'affecte pas un véhicule dont l'assurance, la visite technique ou l'autorisation est
    expirée à la date de la mission ;
  - `passengerCount` ne dépasse pas la capacité du véhicule ;
  - les transitions de statut suivent le cycle de vie ci-dessus.

## Conventions

- TypeScript strict (`tsconfig.base.json`). Éviter `any`.
- Commits conventionnels : `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- **Interface en français.** Identifiants du code en anglais, commentaires en français.
- Dates des missions stockées avec fuseau ; affichage en heure `Africa/Casablanca`.
- Montants en `Decimal`, jamais en flottant.
- Ne jamais committer de `.env` ; documenter chaque variable dans le `.env.example` voisin.
- Les changements de schéma passent par une migration (`npm run db:migrate`), à committer.
- L'API est en modules ES : les imports relatifs se terminent par `.js`.
- ESLint reste en 9 tant que les plugins de `eslint-config-next` ne supportent pas la 10.
- Rester compatible Windows (scripts npm sans commandes propres à un shell).

## Commandes

`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm run format` ·
`npm test` · `npm run db:validate` · `npm run db:deploy` · `npm run db:seed` · `npm run setup:ai`

Avant de committer : `lint`, `typecheck`, `format:check` et `test` doivent passer.

Les tests de l'API tournent sur une vraie base (`DATABASE_URL_TEST`), qu'ils vident.

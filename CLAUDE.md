# care-car — carnet d'entretien véhicules

Application web responsive (mobile d'abord) de suivi d'entretien de véhicules personnels. **`openspec/specs/` est la source de vérité** (une spec par capacité) : ne lire que celles utiles. En cas d'écart entre code et spec, le signaler au lieu de choisir en silence.

Tout changement de comportement passe par OpenSpec : `/openspec-propose` → `/openspec-apply-change` → `/openspec-verify-change` → `/openspec-archive-change`.

## Commandes

- `pnpm check` : typecheck + lint + tests (commande unique de vérification ; couverture 100 % branches sur `src/domain`).
- `pnpm test:e2e` : Playwright, viewport mobile, build de production, session injectée par `e2e/fixtures.ts`.
- `pnpm db:generate` : génère une migration depuis `src/server/db/schema.ts`. Les migrations s'appliquent au démarrage de l'app.
- `pnpm format` : Prettier (aussi appliqué par hook après chaque édition).

## Carte du code

- `openspec/` : `specs/` (comportement attendu), `changes/` (changements en cours et archivés), `config.yaml` (glossaire, hors périmètre).
- `src/domain/` : moteur de règles, **pur** (ni base, ni HTTP, ni framework ; `today` injecté).
- `src/server/db/` : client Drizzle, schéma. `src/server/data/` : **seule** couche d'accès base, filtrée par `ownerId`.
- `src/server/auth/` (Better Auth), `src/server/services/` (pdf, ical, files).
- `src/app/`, `src/components/` (`ui/` = shadcn via CLI), `e2e/`, `seed/`, `drizzle/` (migrations générées, immuables).
- Les `.claude/rules/*.md` se chargent selon les chemins touchés : elles portent les règles détaillées.

## Règles structurantes (spec entre parenthèses)

- Isolation par propriétaire ; un admin ne voit pas les véhicules des autres (`access-control`). Imposée par lint + test d'isolation.
- Liste blanche `user.allowed` vérifiée à chaque requête (`access-control`) ; fichiers servis après contrôle du propriétaire (`invoices`).
- Montants en centimes entiers TTC ; dates ISO `YYYY-MM-DD`.
- Km saisi = km **affiché** ; tous les calculs utilisent le km **réel** (`odometer`).
- MO jamais répartie entre opérations ; analyses par type d'opération = pièces seules (`costs`).
- Factures : PDF uniquement (conversion d'images reportée) ; magic bytes ; 10 Mo par envoi (`invoices`).
- Seuils 28 jours / 1 000 km = constantes (`src/domain/constants.ts`).
- Pas de worker ni de tâche planifiée ; pas de serverless (SQLite).
- Contrôle technique : contre-visite sans effet ; 1re échéance = immatriculation + 48 mois, puis 24 (`due-dates`).
- iCal : cible Apple Calendar, `VALARM` J-28, pas de second événement (`ical-feed`).

## Conventions

- Interface en français uniquement, glossaire dans `openspec/config.yaml`. Identifiants de code en anglais, alignés sur `src/server/db/schema.ts`.
- Catalogue et plans types : `seed/catalogue.json` (rédigé depuis l'export Numbers).
- Secrets uniquement en variables d'environnement (`.env.example` liste les noms), jamais dans le dépôt.
- pnpm uniquement. Commits Conventional Commits en anglais ; aucun push ni PR sans accord.

## Définition de « fini »

1. `pnpm check` vert. Un hook Stop le lance et bloque tant qu'il échoue.
2. `pnpm test:e2e` vert pour le parcours touché.
3. `/openspec-verify-change` sans écart bloquant.
4. Change archivé (`/openspec-archive-change`).

## Pièges

- Cette version de Next diffère de l'entraînement du modèle : lire `node_modules/next/dist/docs/` (voir `.claude/rules/nextjs.md`).
- Point ouvert ou ambigu d'une spec : s'arrêter et poser la question, ne pas trancher seul.
- Une correction qui se répète devient une règle dans `.claude/rules/` ou une règle lint, pas une mémoire auto.

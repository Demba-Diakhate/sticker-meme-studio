# Phase 4 — Projets et sauvegarde ✅

> Rapport de phase — branche `dev` — 2026-11-28.
> Seuls les tests réellement exécutés sont reportés ci-dessous.

## Objectif

Sauvegarder, restaurer, lister et supprimer les projets personnels, avec des ressources privées et une RLS propriétaire stricte.

## Fonctionnalités livrées

- API projets complète :
  - `GET /api/projects` : liste des projets de l'utilisateur connecté.
  - `POST /api/projects` : création avec validation serveur, upload des images et de la miniature.
  - `GET /api/projects/[id]` : lecture du document Fabric prêt à être restauré.
  - `PATCH /api/projects/[id]` : mise à jour du titre, du document et/ou de la miniature ; suppression des anciennes ressources devenues inutilisées.
  - `DELETE /api/projects/[id]` : suppression de la ligne puis nettoyage des objets Storage autorisés.
  - `GET /api/projects/assets/[projectId]/[filename]` : ressource privée servie au propriétaire via une URL signée de courte durée.
- Validation serveur du document Fabric : version, mode, dimensions, nombre d'objets/images, propriétés autorisées, couleurs, ombres, sources d'images, taille JSON (8 Mo) et miniatures PNG (2 Mo).
- Les images embarquées (`data:image/...`) sont décodées côté serveur, envoyées dans le bucket privé `projects`, puis remplacées dans le JSON par un chemin interne strict `/api/projects/assets/<project-id>/<asset-id>.<ext>`. Aucune URL `blob:` n'est persistée.
- Les projets déjà restaurés conservent leurs chemins internes : aucun nouvel upload n'est effectué tant que l'image n'est pas remplacée par une nouvelle donnée locale.
- Miniature générée depuis le canvas à l'aide de `editor.exportImage()` (`0.25×`, PNG, fond transparent pour les stickers) et stockée dans `thumbnails`.
- `SaveDialog` dans l'éditeur : enregistrement, mise à jour, nouveau projet, chargement automatique depuis `?project=<uuid>` via `editor.loadDocument()`.
- `/dashboard` affiche les trois projets récents ; `/my-creations` affiche la liste réelle avec ouverture et suppression.

## Migration

- Nouvelle migration : `supabase/migrations/20261128010000_private_project_thumbnails.sql`.
- Le bucket `thumbnails` passe de public à privé ; la policy anonyme `storage_public_read_thumbnails` est supprimée. La policy `storage_owner_all_thumbnails` reste seule et impose le préfixe `thumbnails/<user-id>/`.
- La table `public.projects` possédait déjà une RLS propriétaire stricte (`projects_owner_all`) : aucune modification de table ni nouvelle policy n'était nécessaire.
- Décision documentée : les miniatures de projets sont des données privées. La Phase 6 utilisera le bucket public `creations` (ou une stratégie explicite distincte) pour les créations publiées ; aucune miniature de projet n'est exposée sans session.

## Fichiers créés

- `supabase/migrations/20261128010000_private_project_thumbnails.sql`
- `src/features/projects/types.ts`
- `src/features/projects/validation.ts`
- `src/features/projects/validation.test.ts`
- `src/features/projects/server-auth.ts`
- `src/features/projects/service.ts`
- `src/features/projects/http.ts`
- `src/app/api/projects/route.ts`
- `src/app/api/projects/[id]/route.ts`
- `src/app/api/projects/assets/[projectId]/[filename]/route.ts`
- `src/components/projects/SaveDialog.tsx`
- `src/components/projects/ProjectGrid.tsx`
- `docs/PHASE-4.md`

## Fichiers modifiés

- `package.json` : le script `test` exécute désormais les tests de validation de l'éditeur et des projets.
- `src/lib/editor/validation.ts` : `validateImageSource()` accepte uniquement les chemins internes d'assets projects bien formés, en plus des data URL image et des URL HTTPS déjà autorisées.
- `src/lib/editor/validation.test.ts` : cas supplémentaires pour les chemins internes (traversée, token, UUID invalide refusés).
- `src/components/editor/EditorLayout.tsx` : ajout de `SaveDialog` à côté de `ExportDialog`.
- `src/app/(protected)/dashboard/page.tsx` : section « Projets récents » alimentée par la base, dans une frontière Suspense avec `await io()`.
- `src/app/(protected)/my-creations/page.tsx` : liste réelle des projets avec suppression.

## Tests exécutés et résultats observés

### Vérifications locales

- `npm test` : **23/23 réussis** (18 tests éditeur existants/étendus + 5 tests de validation projets).
- `npx tsc --noEmit` : réussi, aucune erreur.
- `npm run lint` : réussi, aucune erreur ni avertissement.
- `npm run build` : réussi avec Next.js `16.4.6` et Cache Components ; 22 routes générées. Les routes `/api/projects`, `/api/projects/[id]` et `/api/projects/assets/[projectId]/[filename]` sont dynamiques (`ƒ`), les pages protégées restent en Partial Prerender (`◐`).
- `npx supabase db reset` : migrations `20261128000000_initial_schema.sql` et `20261128010000_private_project_thumbnails.sql` appliquées sans erreur.
- Requêtes SQL de contrôle : `projects` et `thumbnails` ont `public = false` ; la seule policy Storage sur `thumbnails` est `storage_owner_all_thumbnails` (role `authenticated`, commande `ALL`).

### Intégration HTTP (deux comptes locaux réels)

Scénario exécuté contre le serveur Next local avec des sessions SSR réelles :

- `GET /api/projects` sans session → `401`.
- `POST /api/projects` (document avec image intégrée + miniature PNG) → `201` ; l'image est convertie en chemin `/api/projects/assets/<project-id>/<asset-id>.png`, sans `blob:`.
- Le propriétaire voit le projet dans `GET /api/projects` ; le second compte ne le voit pas.
- `GET /api/projects/[id]` du propriétaire → `200` ; du second compte → `404`.
- Ressource privée : le propriétaire obtient une redirection `302` vers une URL signée valide, puis le PNG est servi (`200`, `image/png`) ; le second compte obtient `404` et un visiteur anonyme `401`.
- Les URL publiques `storage/v1/object/public/projects/...` et `storage/v1/object/public/thumbnails/...` ne retournent pas `200`.
- `PATCH` du projet (titre + document restauré modifié + nouvelle miniature) → `200`, modifications persistées.
- Un second `PATCH` avec le document exact issu d'un `GET` → `200` : cycle sauvegarde → restauration → enregistrement validé.
- Le second compte ne peut ni `PATCH` ni `DELETE` le projet (`404`).
- `DELETE` du propriétaire → `204` ; le `GET` suivant et la ressource d'image renvoient `404`.

### Pages protégées

- `/my-creations` sans session → redirection `307` vers `/login`.
- `/dashboard` avec session → `200` et section « Projets récents » présente dans le HTML.
- `/my-creations` avec session → `200`, projet enregistré visible et lien `/editor/meme?project=<uuid>` présent.

## Problèmes rencontrés et corrections

- Lors de la première écriture de `createProject()`, l'identifiant généré pour les chemins Storage n'était pas fourni à l'insertion : PostgreSQL générait un autre `id`, ce qui rendait les chemins d'assets incompatibles avec la ligne. Correction : insertion explicite de `id: projectId`. Le test d'intégration a été rejoué après correction et tous les contrôles sont passés.
- Next.js 16 avec Cache Components refuse `export const dynamic = 'force-dynamic'` dans un Route Handler. Les déclarations ont été retirées ; les handlers restent dynamiques car ils lisent les cookies via `getClaims()`.
- La règle ESLint `react-hooks/error-boundaries` interdit de construire du JSX dans un `try/catch` : les pages récupèrent désormais les données dans le `try`, puis construisent le JSX après.

## Limites

- L'automatisation des clics navigateur n'a pas permis de rejouer l'interface `SaveDialog` de bout en bout pendant cette phase. La restauration a néanmoins été validée au niveau du document transmis à `editor.loadDocument()` (cycle HTTP complet) et le moteur de restauration lui-même avait déjà été vérifié dans le navigateur en Phase 3.
- Aucun projet Supabase hébergé n'est lié : toutes les vérifications Storage et RLS ont été effectuées sur le stack local. Le projet hébergé devra être revérifié avant déploiement.

## Décisions à valider plus tard

- La Phase 6 devra définir explicitement la stratégie de miniatures publiques désormais que `thumbnails` est privé : bucket public `creations`, nouveau bucket public dédié ou URLs signées générées serveur. Aucune solution n'a été improvisée ici.

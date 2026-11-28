# Rapport — Phase 7 : Interactions et administration

> Branche `dev` — 2026-11-28. Phase 7 terminée, Phase 8 non ouverte.
> Ce rapport ne consigne que des tests réellement exécutés et observés en local.

## Objectif

Rendre l'application interactive et administrable sans contourner RLS : likes,
favoris, signalements, décision administrative, modération et journal immuable.
Aucun contenu n'est supprimé automatiquement sur simple signalement ; aucun
compteur n'est écrit par le client.

## Fonctionnalités livrées

### Interactions

- `POST/DELETE /api/creations/[id]/like` : like unique par `(user_id, creation_id)`,
  doublon traité comme idempotent (`23505` absorbé), compteur mis à jour uniquement
  par le trigger `likes_update_counter`.
- `POST/DELETE /api/creations/[id]/favorite` : favori unique par utilisateur et
  création, lecture strictement propriétaire.
- `GET /api/favorites` : liste des favoris de l'utilisateur authentifié (100 max),
  avec suppression depuis la page `/favorites`.
- `GET /api/creations/[id]` expose en plus `viewer: { liked, favorited }` pour un
  visiteur authentifié ; un anonyme reçoit `false/false`.
- `POST /api/reports` : motif white-listé (`copyright`, `inappropriate`,
  `harassment`, `spam`, `other`), description optionnelle bornée à 500 caractères,
  `reporter_id = auth.uid()` et statut initial `pending`. La création doit être
  publiée. Le signalement ne modifie jamais la création.

### Administration et modération

- `GET /api/admin/reports` : signalements + journal, réservé aux administrateurs.
- `PATCH /api/admin/reports/[id]` : décision `resolved` ou `dismissed`, note
  optionnelle ; refus d'un second traitement (`409`).
- `POST /api/admin/creations/[id]/moderate` : actions `hide`, `remove`, `restore`,
  raison obligatoire ; refus si la création est déjà dans l'état cible (`409`).
- `/admin` remplace le placeholder : liste des signalements, décisions, modération
  des créations signalées et table du journal de modération.
- Chaque décision et chaque action admin passent par une fonction `SECURITY
  DEFINER` qui écrit `moderation_logs` dans la même transaction. Aucun client ne
  peut modifier le statut d'une création : le garde-fou SQL a été resserré pour
  réserver les champs protégés à `postgres`/`service_role` (les triggers de
  compteurs restent autorisés via `pg_trigger_depth() > 1`).
- Les routes admin utilisent `requireAdminContext()` : `getServerAuth()` puis
  `rpc('is_admin')`, avec réponse JSON `403` au lieu d'une redirection `307`.
  `requireAdmin()` reste le garde final de la page `/admin`.

### Interfaces

- `src/components/interactions/CreationActions.tsx` sur `/meme/[slug]`,
  `/sticker/[slug]` et `/share/[id]` : like, favori, signalement, état initial
  servi par le serveur, messages d'erreur lisibles, lien de connexion pour un
  anonyme.
- `src/components/interactions/FavoriteGrid.tsx` sur `/favorites` : liste réelle
  et retrait d'un favori.
- `src/components/admin/` : `AdminDashboard`, `ReportDecisionForm` et
  `CreationModerationForm`.

## Fichiers créés

- `supabase/migrations/20261128030000_moderation_functions.sql`
- `src/features/auth/admin.ts`
- `src/features/interactions/{service,types}.ts`
- `src/features/moderation/{service,validation,validation.test,types}.ts`
- `src/app/api/creations/[id]/{like,favorite}/route.ts`
- `src/app/api/favorites/route.ts`
- `src/app/api/reports/route.ts`
- `src/app/api/admin/reports/route.ts`
- `src/app/api/admin/reports/[id]/route.ts`
- `src/app/api/admin/creations/[id]/moderate/route.ts`
- `src/components/interactions/{CreationActions,FavoriteGrid}.tsx`
- `src/components/admin/{AdminDashboard,ReportDecisionForm,CreationModerationForm}.tsx`
- `docs/PHASE-7.md`

## Fichiers modifiés

- `src/types/database.ts` : types des RPC `resolve_report` et `moderate_creation`.
- `package.json` : ajout du fichier de tests de modération à `npm test`.
- `src/app/api/creations/[id]/route.ts` : état `viewer` dans la réponse GET.
- `src/app/(protected)/favorites/page.tsx` et `src/app/admin/page.tsx` : vraies données.
- `src/app/(public)/meme/[slug]/page.tsx`, `sticker/[slug]/page.tsx`,
  `share/[id]/page.tsx` : état d'interaction serveur et actions.
- `src/components/library/CreationDetail.tsx` : intègre `CreationActions`.
- `README.md`, `docs/ROADMAP.md`, `docs/AI_CONTEXT.md`.

## Migration et sécurité

`npx supabase db reset` a appliqué les quatre migrations sans erreur, y compris
`20261128030000_moderation_functions.sql`. Les tables `likes`, `favorites`,
`reports` et `moderation_logs` de la migration initiale n'ont pas été
restructurées : seules les fonctions atomiques et le garde-fou de `creations`
ont été ajoutés. `moderation_logs` reste en lecture/insertion admin uniquement
RLS ; aucune politique de mise à jour ou suppression n'existe.

Règles observées dans la fonction `resolve_report` : administrateur uniquement,
statuts `resolved`/`dismissed`, signalement `pending`, écriture atomique du log
avec `admin_id = auth.uid()`. Dans `moderate_creation` : action white-listée,
raison obligatoire, statut cible calculé côté SQL, log atomique. Les deux
fonctions sont `REVOKE ... FROM public, anon` puis `GRANT EXECUTE ... TO
authenticated`.

## Tests exécutés et résultats

### Vérifications statiques

| Commande | Résultat observé |
| --- | --- |
| `npm test` | **42/42** réussis (37 existants + 5 nouveaux tests de validation Phase 7) |
| `npx tsc --noEmit` | réussi, aucune erreur |
| `npm run lint` | réussi, aucune erreur |
| `npm run build` | réussi, 31 pages générées ; nouvelles routes API listées en `ƒ` |
| `npx supabase db reset` | réussi, 4 migrations appliquées |

### Intégration HTTP/navigateur (Supabase local)

Scénario exécuté avec trois comptes réels créés pour l'occasion (auteur, visiteur,
admin), une création publiée temporaire et le serveur `next dev` local.

| Action | Résultat observé |
| --- | --- |
| `GET /api/creations/[id]` avant interaction | `200`, `viewer { liked: false, favorited: false }` |
| `POST /like` deux fois | `200` puis `200` ; `liked: true`, `likesCount: 1` les deux fois (unicité) |
| `POST /favorite` deux fois | `200` puis `200` ; `favorited: true` |
| `GET /api/favorites` (auteur) | `200`, 1 création |
| `GET /api/favorites` (visiteur) | `200`, tableau vide : aucun croisement de comptes |
| `POST /api/reports` | `201`, identifiant renvoyé, création inchangée |
| `POST /api/reports` avec motif `admin` | `400`, motif refusé |
| `GET /api/admin/reports` (visiteur) | `403` |
| `PATCH /api/admin/reports/[id]` (visiteur) | `403` |
| `POST /api/admin/creations/[id]/moderate` (visiteur) | `403` |
| `GET /api/admin/reports` (anonyme, curl) | `401` |
| `PATCH /api/admin/reports/[id]` (admin) | `200`, statut `resolved`, log `report_resolved` présent |
| Second `PATCH` du même signalement | `409`, aucun second log |
| `POST .../moderate` avec action `delete` | `400` |
| `POST .../moderate` avec `hide` | `200`, statut `hidden`, log `hide` avec raison |
| Second `hide` | `409` |
| `POST .../moderate` avec `restore` | `200`, statut `published`, troisième log |
| `GET /api/admin/reports` (admin) | `200`, 1 signalement traité, 1 signalement `pending` créé via l'UI, 3 logs |
| `GET /api/creations/[id]` anonyme après `hide` | `404` |
| `/share/[id]` et `/meme/[slug]` anonymes après `hide` | `404` et `404` |
| Tentative d'élévation de rôle via client anon | `P0001` : « Les champs protégés du profil ne peuvent pas être modifiés » |
| Modification directe du statut par un non-owner | aucune ligne modifiée (RLS), statut inchangé |
| Modification directe du statut par le propriétaire | `P0001` : « Les champs protégés de la création ne peuvent pas être modifiés » |
| Lecture directe de `moderation_logs` par un utilisateur | aucune ligne (RLS) |

### Interface observée

- `/favorites` affiche la création favorite de l'auteur avec bouton « Retirer ».
- `/meme/[slug]` affiche les boutons « J’aime · N », « Retirer des favoris » et
  « Signaler » pour un utilisateur connecté. Un clic sur « J’aime » a fait passer
  le serveur de `liked: true, likesCount: 1` à `liked: false, likesCount: 0`.
- Le formulaire de signalement UI a renvoyé « Signalement transmis à la
  modération. » ; le signalement `spam` est apparu `pending` dans `/admin`.
- `/admin` affiche motif, description, décision, statut de la création et le
  journal avec `report_resolved`, `hide` et `restore` horodatés.

## Problèmes rencontrés et décisions

1. **`POST /api/reports` renvoyait initialement 400.** Le client service utilisait
   `.insert(...).select('id')` ; le `RETURNING` est soumis à la politique RLS
   `select` qui est admin-only, donc le signaleur ne pouvait pas lire sa propre
   ligne. Correction : l'identifiant UUID est généré par le serveur et l'insertion
   ne fait plus de `select`. Résultat observé ensuite : `201`.
2. **Serveur de développement périmé.** Un `next dev` déjà lancé avant les
   modifications servait une version sans `CreationActions`. Après arrêt du PID
   et redémarrage, le composant est apparu dans le HTML et les interactions UI
   ont fonctionné.
3. **Garde admin des Route Handlers.** `requireAdmin()` redirige (`307`), ce qui
   est inadapté à une API JSON. `requireAdminContext()` vérifie explicitement
   `rpc('is_admin')` et lève une `CreationError(403)`.
4. **Statut de création.** Le garde-fou SQL n'autorise plus de changement de
   `status` par un client authentifié, y compris admin ; seules les RPC de
   modération et le client `service_role` de publication peuvent l'écrire.
5. **Aucune suppression automatique** d'une création suite à un signalement :
   `hide` et `remove` nécessitent une action admin explicite avec raison.

## Limites et non-tests

- Aucun projet Supabase hébergé n'a été lié : tout a été vérifié sur le stack
  local. Un projet distant devra être revérifié avant déploiement.
- Aucune suite E2E persistée n'a été ajoutée ; les scénarios ci-dessus ont été
  exécutés manuellement via navigateur/API puis documentés.
- Aucune stratégie de limitation de fréquence n'a été retenue pour like et
  signalement : ce point reste une décision à prendre avant la Phase 8.
- Les fixtures (3 comptes, 1 création, 1 fichier Storage) ont été supprimées.
  Comptages observés après nettoyage : `profiles: 1` (compte préexistant hors
  test), `creations/likes/favorites/reports/moderation_logs/downloads/uploads: 0`,
  objets restants dans le bucket `creations` : 0.

## Critères de sortie

- [x] Un like/favori est unique par utilisateur et création.
- [x] Un utilisateur ne lit que ses favoris.
- [x] Un non-admin ne peut ni lire les signalements ni modifier un statut.
- [x] Les actions admin sont journalisées (décisions et modération).
- [x] Tests d'intégration : like, unlike, favorite, report, décision admin, logs.
- [x] Test RLS : élévation de rôle refusée, modification directe du statut refusée.
- [x] `docs/PHASE-7.md` produit avec les seuls tests observés.

La Phase 7 est close. La Phase 8 reste `⬜ à faire` et n'est pas ouverte.

# Mémoire opérationnelle — Meme & Sticker Studio

> Ce fichier est la source de vérité pour la continuité entre agents et sessions.
> Il est chargé automatiquement par OpenCode via `opencode.jsonc`.
> Dernière mise à jour : 2026-11-28 — branche `dev` — Phase 7 terminée, Phase 8 à faire.

## Règles non négociables

- Spécification source : `C:\Users\DELL\Downloads\MEME & STICKER STUDIO.md` (hors dépôt). Si elle est indisponible, s'en tenir à `README.md` et aux rapports de phase.
- Ne jamais inventer de données, de tests réussis ou d'état « terminé ».
- Ne jamais exposer `SUPABASE_SERVICE_ROLE_KEY` au frontend ni contourner RLS.
- Ne jamais pusher directement sur `main`. Travailler sur `dev`, committer avant de terminer une session.
- Avant d'écrire du code Next.js, lire le guide concerné dans `node_modules/next/dist/docs/`.
- Après changement de code : `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- Maintenir ce fichier à jour avec la commande `/handoff`.
- La roadmap exhaustive est `docs/ROADMAP.md` : ne travailler que sur la phase marquée `🟡 EN COURS` et ne jamais franchir un gate non validé.
- Le rapport d'audit est `docs/PHASE-0.md` ; les rapports de phase suivants sont `docs/PHASE-N.md`.

## État actuel

| Élément | État |
| --- | --- |
| Branche | `dev` |
| Dernier jalon | Phase 7 terminée : likes/favoris uniques, signalements, décisions admin, modération `hide`/`remove`/`restore` et journal immuable ; interfaces `/favorites` et `/admin` réelles |
| Projet Supabase | local opérationnel ; aucun projet hébergé lié |
| Docker local | disponible (Docker Desktop `29.8.0`) |
| Migrations | appliquées en local via `npx supabase db reset` : initiale, `thumbnails` privé (Phase 4), `20261128020000_uploads_and_publication.sql` (Phase 6) et `20261128030000_moderation_functions.sql` (Phase 7) |
| Auth / RLS / Storage runtime | vérifiés en local : inscription/jeton, `/dashboard`, RLS à deux comptes, API projets et assets privés, publication, refus d'écriture directe dans `creations`, élévation de rôle et changement de statut refusés, journal illisible par un utilisateur ; non testés sur projet hébergé |
| Moteur graphique | Fabric.js `7.4.0`, hook unique `src/hooks/use-editor.ts`, composants dans `src/components/editor/` dont `PublishDialog` |
| Produits | Meme Maker (3 formats, alignement/contour/ombre) et Sticker Maker (gomme, transparent, export WhatsApp) vérifiés dans le navigateur ; sauvegarde/chargement et publication depuis l'éditeur validés |
| Bibliothèque | API publiques `/api/categories`, `/api/templates`, `/api/creations` et pages `/memes`, `/stickers`, `/explore`, `/meme/[slug]`, `/sticker/[slug]` vérifiées en HTTP ; aucun contenu fictif conservé |
| Interactions | `POST/DELETE /api/creations/[id]/like` et `/favorite`, `GET /api/favorites`, `POST /api/reports`, `GET /api/creations/[id]` avec `viewer` ; tests local 200/201/400/401/403/404/409 observés |
| Administration | `GET /api/admin/reports`, `PATCH /api/admin/reports/[id]`, `POST /api/admin/creations/[id]/moderate` via `requireAdminContext()` ; RPC atomiques avec log ; `/admin` opérationnel |
| Prochaine phase | Phase 8 — finalisation (tests E2E persistés, performance, SEO, responsive, déploiement) |
| Roadmap | `docs/ROADMAP.md` — Phases 0/1/2/3/4/5/6/7 ✅, Phase 8 ⬜, Gate G1 ✅ (local) |

## Phase 1 — déjà réalisé

- Next.js 16, React 19, Tailwind CSS 4, `@supabase/ssr`, Zod installés.
- Clients Supabase navigateur, serveur et proxy ; rafraîchissement via `getClaims()` ; point d'entrée `src/proxy.ts`.
- Auth SSR : login, register, forgot-password, update-password, confirm et sign-out.
- Migration `supabase/migrations/20261128000000_initial_schema.sql` : tables, index, triggers de compteurs, RLS, buckets Storage et catégories réelles.
- Routes publiques, protégées et admin avec placeholders explicites pour les fonctionnalités non livrées.
- Gate G1 franchi en local : migration appliquée, Auth vérifiée, RLS testée avec deux comptes réels (8/8), garde admin confirmée en `307` pour un `user` et en `200` pour un admin, aucun `service_role` dans les 22 fichiers du bundle client.
- `npx tsc --noEmit`, `npm run lint` et `npm run build` exécutés avec succès après les corrections.
- Rapport détaillé : `docs/PHASE-1.md`.

## Phase 2 — déjà réalisé

- Fabric.js `7.4.0` installé et importé dynamiquement dans `useEditor` ; les composants n'importent jamais Fabric.
- `src/hooks/use-editor.ts` : init/nettoyage du canvas, snapshot, ajout texte/emoji/forme/image, sélection, duplication, suppression, verrouillage, calques, historique, zoom, formats, export JSON/image et import JSON.
- 11 composants dans `src/components/editor/` ; `/editor/meme` et `/editor/sticker` utilisent `EditorLayout`.
- Validation pure dans `src/lib/editor/` : fichiers, dimensions, couleurs, textes, URL HTTPS/data image, documents JSON et limites (80 objets, 20 images, 8 Mo, 4096 px).
- `npm test` 12/12, `npx tsc --noEmit`, `npm run lint`, `npm run build` au vert.
- Vérification navigateur : ajout/transformation/annulation/rétablissement/zoom, export PNG (signature vérifiée), export/restauration JSON, image locale en data URL sans `blob:`, sticker 512 × 512 transparent (alpha 0), responsive 390/820/1440 sans débordement de page.
- Rapport détaillé : `docs/PHASE-2.md`.

## Phase 3 — déjà réalisé

- Meme Maker : formats `1080×1080`, `1080×1350`, `1200×675` ; contrôles texte taille, alignement, contour et ombre ; valeurs sérialisées dans le document.
- Sticker Maker : canvas `512×512` transparent, gomme manuelle (aplatissement des images, effacement `destination-out`), export PNG transparent et variante WhatsApp `512×512`.
- Corrections vérifiées : origine explicite `left/top` des objets Fabric 7.4.0, ombre normalisée via `toObject()` après restauration, clic de gomme enregistré dans l'historique après mise à jour asynchrone de la source, case « Contour » basée sur `stroke`.
- Validation ajoutée : alignements, ombres, contours, opérations de composition et cible d'export ; 16 tests unitaires réussis.
- `npx tsc --noEmit`, `npm run lint` et `npm run build` au vert après les corrections.
- Vérification navigateur : PNG meme `1080×1350` (53 880 octets), PNG sticker et WhatsApp `512×512` (8 156 octets, RGBA, alpha 0 sur les zones effacées), restauration JSON avec alignement/contour/ombre conservés, refus d'une couleur d'ombre `url(...)`.
- Rapport détaillé : `docs/PHASE-3.md`.

## Phase 4 — déjà réalisé

- API projets : `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/[id]` et `GET /api/projects/assets/[projectId]/[filename]`.
- Validation serveur du document Fabric, du titre, des data URL image et des miniatures PNG ; aucun `blob:` ni chemin Storage public n'est persisté.
- Images privées stockées dans `projects/<user-id>/<project-id>/images/` et servies au propriétaire par URL signée de 300 secondes ; miniature dans `thumbnails/<user-id>/<project-id>.png`.
- `thumbnails` est désormais privé via `supabase/migrations/20261128010000_private_project_thumbnails.sql` ; la table `projects` garde sa RLS propriétaire existante.
- `SaveDialog` dans l'éditeur et pages `/dashboard` + `/my-creations` alimentées par les projets réels, avec ouverture et suppression.
- `npm test` 23/23, `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npx supabase db reset` réussis ; intégration HTTP à deux comptes et pages protégées vérifiées en local.
- Limite observée : les clics de bout en bout dans `SaveDialog` n'ont pas pu être automatisés ; la restauration a été validée par le cycle HTTP complet et le moteur Fabric lui-même avait été vérifié en Phase 3.
- Rapport détaillé : `docs/PHASE-4.md`.

## Phase 5 — déjà réalisé

- API publiques : `GET /api/categories` (catégories actives), `GET /api/templates` (modèles `active` en catégorie active) et `GET /api/creations` (créations `published` avec recherche, filtres, tri et pagination).
- Pages `/memes`, `/stickers`, `/explore` alimentées par les données réelles ; `/memes` et `/stickers` forcent leur type. Formulaires GET, réinitialisation et pagination serveur.
- Pages `/meme/[slug]` et `/sticker/[slug]` avec métadonnées dynamiques et vrai statut `404` pour un slug absent, invalide ou du mauvais type.
- Aucune migration : les policies `categories_read_active`, `templates_read_active` et `creations_read` de la migration initiale suffisent. Les six catégories réelles existent déjà ; aucun modèle ni aucune création fictive n'est conservé.
- `npm test` 28/28, `npx tsc --noEmit`, `npm run lint` et `npm run build` réussis ; intégration HTTP en local avec fixtures temporaires puis suppression vérifiée (0 résidu).
- Limite observée : aucun scénario Playwright dans cette phase ; les pages ont été vérifiées par réponses HTTP et contenu rendu, pas par interactions UI automatisées.
- Rapport détaillé : `docs/PHASE-5.md`.

## Phase 6 — déjà réalisé

- Sharp `0.35.5` : signature binaire, décodage réel, limites 5 Mo / 64–4096 px,
  contraintes sticker carré transparent, miniature PNG 400 px et chemins générés
  par le serveur. La validation pure est séparée du service Sharp pour les tests Node.
- `POST /api/uploads` et `DELETE /api/uploads/[id]` avec suivi `uploads`
  (`pending`/`used`/`deleted`) ; le bucket public `creations` n'accepte plus
  d'écriture client. Migration `20261128020000_uploads_and_publication.sql`.
- `POST /api/creations` et `GET/PATCH/DELETE /api/creations/[id]` : liste blanche
  stricte, slug serveur, catégorie active compatible, projet possédé, publication
  visible seulement après validation. Tout échec supprime l'upload et ses fichiers,
  ainsi qu'une création insérée mais non finalisée.
- `/share/[id]` avec SEO/Open Graph/Twitter et vrai `404` ; `ShareActions` propose
  copie, Web Share API avec repli, WhatsApp, Facebook, X et téléchargement. Aucun
  partage direct vers Instagram n'est annoncé.
- `POST /api/creations/[id]/download` : anonyme, clé d'idempotence UUID, octets
  réels en `attachment`, `X-Download-Counted` ; comptage par `record_download()`
  `SECURITY DEFINER` et trigger serveur, jamais par le client.
- Miniatures publiques : image et miniature des créations publiées vont dans le
  bucket public `creations`, car `thumbnails` reste privé depuis la Phase 4.
- `npm test` 37/37, `npx tsc --noEmit`, `npm run lint` et `npm run build` réussis ;
  intégration UI/API, SEO, partage, téléchargement idempotent, sécurité binaire/JSON/
  Storage et nettoyage des orphelins vérifiés en local ; fixtures supprimées (0 résidu).
- Aucune suite E2E persistée ni projet Supabase hébergé testé.
- Rapport détaillé : `docs/PHASE-6.md`.

## Phase 7 — déjà réalisé

- Migration `20261128030000_moderation_functions.sql` : `resolve_report()` et
  `moderate_creation()` en `SECURITY DEFINER`, chacune avec insertion atomique
  dans `moderation_logs` ; `guard_creation_fields()` resserré (statut, `slug`,
  `user_id` et compteurs réservés à `postgres`/`service_role`, triggers autorisés).
- API likes/favoris avec unicité `(user_id, creation_id)`, idempotence sur
  `23505`, compteurs uniquement par trigger ; `GET /api/creations/[id]` expose
  `viewer: { liked, favorited }`.
- `POST /api/reports` : motif white-listé, insertion sans `RETURNING` (la lecture
  est admin-only), UUID généré côté serveur ; aucun contenu modifié au signalement.
- API admin : `requireAdminContext()` renvoie un JSON `403` sans redirection ;
  décisions `resolved`/`dismissed` et modération `hide`/`remove`/`restore`
  uniquement par RPC journalisée ; `requireAdmin()` reste le garde de la page.
- Pages `/favorites` et `/admin` réelles ; `CreationActions` sur trois pages
  publiques, `FavoriteGrid` et `AdminDashboard` avec formulaire de décision et
  de modération.
- `npm test` 42/42, `npx tsc --noEmit`, `npm run lint`, `npm run build` et
  `npx supabase db reset` réussis ; intégration HTTP/UI locale à trois comptes,
  statuses 200/201/400/401/403/404/409, RLS et logs vérifiés, fixtures supprimées.
- Aucune suite E2E persistée ni projet Supabase hébergé testé ; aucune stratégie
  de limitation de fréquence retenue pour like et signalement.
- Rapport détaillé : `docs/PHASE-7.md`.

## Bloquants / environnement

- Aucun bloquant local : Supabase local démarre et la migration est appliquée.
- `.env.local` contient les clés locales et est ignoré par Git ; ne jamais le committer ni imprimer les clés.
- Pour la production : projet Supabase hébergé encore à lier, confirmation d'email et upload réel sur hébergé non testés, premier admin à créer manuellement en SQL.

## Décisions techniques

- Next.js 16 : `src/proxy.ts` remplace `middleware.ts`.
- `cacheComponents: true` impose `<Suspense>` autour de `cookies()`, `searchParams`, `params` et des lectures de session.
- Session dans le proxy via `getClaims()` uniquement, jamais `getSession()`.
- Rôle admin : source de vérité `public.profiles.role` via `public.is_admin()` en `SECURITY DEFINER` ; l'inscription force `'user'`.
- Formulaires : `useActionState` + Zod ; React Hook Form non installé.
- Catégories seedées comme taxonomie réelle ; templates non seedés, réservés à l'administration.
- Pied de page sans `new Date()` afin de rester compatible avec le prerender Cache Components.
- Migration : `public.is_admin()` définie après les tables ; `storage.objects` garde son RLS natif et ses policies uniquement.
- `/admin` filtré dans le proxy via `rpc('is_admin')` avant rendu (redirection HTTP `307`) ; `requireAdmin()` reste le contrôle final.
- `await io()` dans `AdminContent()` car la validation JWT du SDK Supabase lit `Date.now()` en prerender.
- Likes/favoris et modération ont remplacé les placeholders de Phase 1 en Phase 7 ; la persistance serveur des projets est livrée en Phase 4 et la publication en Phase 6.
- Phase 2 : Fabric chargé par `import('fabric')` dans un effet, canvas libéré avec `off()` + `dispose()` ; liste blanche de sérialisation alignée sur Fabric 7.4.0 (inclure `path`, sinon l'export JSON échoue) ; types de documents limités à ceux créés par le moteur.
- Phase 2 : les images locales sont converties en data URL (jamais de `blob:` persistant) ; URL distantes limitées au HTTPS public ; couleurs limitées à hex/rgb sans URL.
- Phase 3 : Fabric 7.4.0 positionne les objets avec `originX/originY = 'center'` par défaut ; la création d'objets fixe explicitement `'left'/'top'`.
- Phase 3 : `fabric.Shadow` contient des clés internes ; `readShadow()` appelle `toObject()` avant validation.
- Phase 3 : la gomme aplatit les images en un calque PNG transparent et n'agit que sur les images ; l'historique est validé après la mise à jour asynchrone de la source. Aucun composite n'est persisté dans le JSON.
- Phase 3 : l'export WhatsApp est calculé par `resolveExportMultiplier`, avec cible `512×512` et transparence forcée ; `globalCompositeOperation` reste limité à `source-over`.
- Phase 4 : `thumbnails` est privé ; les miniatures de projets passent par `GET /api/projects/assets/[projectId]/thumbnail.png`, qui vérifie le propriétaire puis redirige vers une URL signée courte. Aucune miniature de projet n'est servie publiquement.
- Phase 4 : les images embarquées sont décodées et téléversées côté serveur, puis remplacées dans le JSON par un chemin interne validé par expression régulière stricte (UUID, extension, sans query ni traversée). Aucun `blob:` ni URL publique Storage n'est persisté.
- Phase 4 : les Route Handlers ne déclarent pas `dynamic = 'force-dynamic'` (incompatible avec Cache Components) ; la lecture des cookies via `getClaims()` les rend dynamiques. Les Server Components qui lisent les projets utilisent `<Suspense>` et `await io()`.
- Phase 5 : les lectures publiques Supabase passent par `await io()` dans `src/features/library/service.ts` ; les Route Handlers de bibliothèque restent dynamiques via `request.nextUrl.searchParams`, sans `dynamic = 'force-dynamic'`.
- Phase 5 : `listTemplates()` filtre explicitement `status = 'active'` et la catégorie active en plus de la RLS ; `listCreations()` utilise `count: 'exact'` et `range()` serveur. La recherche neutralise les jokers `%` et `_`.
- Phase 5 : les pages de détail utilisent `await connection()` et `export const instant = false` pour décider du `404` avant le flux. Un `notFound()` dans un composant streamé ne donnait qu'un corps 404 avec un statut HTTP `200`.
- Phase 5 : `loadDetailCreation()` est mémoïsé par requête avec `cache()` de React pour partager la lecture entre `generateMetadata()` et la page. Attention : ne jamais envelopper `notFound()` dans un `try/catch` qui l'absorberait.
- Phase 6 : le bucket `thumbnails` reste privé ; les miniatures des créations publiées utilisent le bucket public `creations` avec un chemin validé par `src/lib/storage/creations.ts`. Les projets privés restent sur leur chemin signé.
- Phase 6 : `src/lib/supabase/service-role.ts` est `server-only` et utilise un client non typé ; aucune clé `service_role` ni fonction de création n'apparaît dans le bundle client (vérifié dans `.next/static`).
- Phase 6 : la publication est API-only, avec liste blanche de champs et slug serveur ; `publishCreation()` nettoie uploads, fichiers et création non finalisée sur tout échec.
- Phase 6 : `record_download()` et le trigger `downloads_update_counter` sont la seule source des compteurs ; la clé d'idempotence est un UUID fourni par le client mais validée serveur.
- Phase 7 : `requireAdminContext()` (`getServerAuth()` + `rpc('is_admin')`) est utilisé dans chaque Route Handler admin pour répondre en JSON `403` ; `requireAdmin()` garde la page `/admin` avec redirection.
- Phase 7 : les routes like/favorite utilisent le client de session et l'unicité SQL ; un doublon (`23505`) est idempotent, le compteur `likes_count` n'est jamais écrit par le client.
- Phase 7 : une insertion dans `reports` ne doit pas appeler `.select()` : le `RETURNING` est soumis à la politique `select` admin-only. L'identifiant est généré par le serveur avec `crypto.randomUUID()`.
- Phase 7 : `resolve_report()` et `moderate_creation()` écrivent `moderation_logs` dans la même transaction ; `moderation_logs.action` est white-listé par la validation serveur car SQL n'a pas de `check`. Aucune modération n'est déclenchée automatiquement par un signalement.
- Phase 7 : `guard_creation_fields()` refuse tout changement de `status`/`slug`/`user_id`/compteurs par un client authentifié ; `pg_trigger_depth() > 1` laisse les triggers de compteurs fonctionner.

## Fichiers clés

- `README.md` — setup, stack, roadmap courte.
- `docs/ROADMAP.md` — séquence complète des phases 0 à 8, gates et critères de sortie.
- `docs/PHASE-0.md` — rapport d'audit.
- `docs/PHASE-1.md` — rapport de la Phase 1.
- `docs/PHASE-2.md` — rapport de la Phase 2 (moteur graphique et tests observés).
- `docs/PHASE-3.md` — rapport de la Phase 3 (deux éditeurs et tests navigateur).
- `docs/PHASE-4.md` — rapport de la Phase 4 (API projets, ressources privées et tests observés).
- `docs/PHASE-5.md` — rapport de la Phase 5 (bibliothèque publique et tests HTTP observés).
- `docs/PHASE-6.md` — rapport de la Phase 6 (publication, partage et tests observés).
- `docs/PHASE-7.md` — rapport de la Phase 7 (interactions, administration et tests observés).
- `docs/AI_CONTEXT.md` — ce fichier, mémoire opérationnelle.
- `AGENTS.md` — règles Next.js managées et pointeur de continuité.
- `opencode.jsonc` — charge ce fichier comme instruction permanente.
- `.opencode/commands/resume.md` — commande `/resume`.
- `.opencode/commands/handoff.md` — commande `/handoff`.
- `supabase/migrations/20261128000000_initial_schema.sql` — schéma, RLS et Storage.
- `supabase/migrations/20261128010000_private_project_thumbnails.sql` — passage du bucket `thumbnails` en privé.
- `supabase/migrations/20261128020000_uploads_and_publication.sql` — suivi des uploads et retrait des écritures client sur `creations`.
- `supabase/migrations/20261128030000_moderation_functions.sql` — RPC de résolution et modération journalisées, garde des champs protégés.
- `src/proxy.ts`, `src/lib/supabase/**`, `src/features/auth/**` — socle Auth/session.
- `src/features/projects/**`, `src/app/api/projects/**`, `src/components/projects/**` — persistance et gestion des projets.
- `src/features/library/**`, `src/app/api/{categories,creations,templates}/**`, `src/components/library/**` — bibliothèque publique et pages de détail.
- `src/features/uploads/**`, `src/features/creations/**`, `src/lib/image/**`, `src/lib/storage/**`, `src/app/api/uploads/**`, `src/app/api/creations/[id]/download/**`, `src/components/sharing/**`, `src/app/(public)/share/[id]/page.tsx` — publication, partage et téléchargement.
- `src/features/interactions/**`, `src/features/moderation/**`, `src/features/auth/admin.ts`, `src/app/api/admin/**`, `src/app/api/{favorites,reports}/**`, `src/app/api/creations/[id]/{like,favorite}/**`, `src/components/interactions/**`, `src/components/admin/**` — interactions et administration.

## Reprise après nouvelle session

1. Lancer `/resume`, ou lire ce fichier avec `docs/ROADMAP.md`, `README.md` et le rapport de la phase courante.
2. Vérifier `git status --short`, `git branch --show-current` et `git log --oneline -5`.
3. Vérifier la phase `🟡 EN COURS` dans `docs/ROADMAP.md` (aucune après la Phase 7) ; ne pas reconstruire les phases déjà terminées ni ouvrir la Phase 8 sans décision.
4. Signaler toute divergence avant de modifier quoi que ce soit.

## Prochaine action

Ne pas ouvrir la **Phase 8** avant une décision explicite de démarrage : aucune phase n'est `🟡 EN COURS` à ce jour, la Phase 7 est close et documentée dans `docs/PHASE-7.md`. Quand la Phase 8 sera ouverte, son objet sera : suite E2E persistée couvrant les 11 scénarios de `docs/ROADMAP.md`, tests multi-navigateurs et responsive, optimisation des images/bundles, SEO global et sitemap si utile, accessibilité, audit sécurité final (secrets, RLS, uploads, limitation de fréquence pour like/signalement), documentation de déploiement Vercel + Supabase et rapport final avec matrice des tests réellement exécutés. Le Gate G1 reste franchi en local : ne pas le rejouer sauf divergence d'environnement. Aucun projet Supabase hébergé n'est lié ; la validation distante reste à faire avant production. Lire le guide Next.js concerné avant tout code et repasser `npm test`, `npx tsc --noEmit`, `npm run lint` et `npm run build` après modification.

## Mise à jour de la mémoire

À chaque fin de session de travail :

1. Mettre à jour la date, la branche, le tableau « État actuel » et la « Prochaine action » ci-dessus.
2. Ajouter ou corriger `docs/PHASE-N.md` si une phase a changé, avec uniquement les tests réellement exécutés.
3. Mettre à jour les statuts et les cases de `docs/ROADMAP.md` ; une seule phase peut être `🟡 EN COURS`.
4. Relancer les vérifications si du code a été modifié.
5. Committer sur `dev` ; jamais de push direct sur `main`.

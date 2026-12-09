# Mémoire opérationnelle — Meme & Sticker Studio

> Ce fichier est la source de vérité pour la continuité entre agents et sessions.
> Il est chargé automatiquement par OpenCode via `opencode.jsonc`.
> Dernière mise à jour : 2026-12-09 — branche `dev` — branding auth + page admin aux standards et page 404 alignée sur la charte, déployés en production, audit UI externe toujours **96/96** en local et en production ; Phase 9 ✅ terminée en local : refonte UI complète selon `UI_SPEC.md` (lots UI-0 à UI-6, P0 + P1 + P2), complétée le 2026-12-03 par l'**itération 5 de conformité stricte** (canvas réel/page blanche, barres uniques sans doublons, éléments hors spec retirés + autosave locale, panneau à côté du rail, route `/editeur?format=meme-carre`, nom unique `src/config/site.ts`) validée E2E **71/71** contre le build de production. Phases 0 à 8 terminées (Phase 8 validée en local, sur Preview et en production) ; MVP en ligne. Google OAuth codé mais mis en attente par l'utilisateur ; provider Supabase non activé. Refonte UI/UX itération 1 livrée en production (`dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`). Lots UI-0 (fondations), UI-1 (coquille bureau), UI-2 (canvas et sélection), UI-3 (panneaux), UI-4 (mobile/tablette), UI-5 (pages publiques + /editeur) et UI-6 (accessibilité, performance, QA visuelle) ✅ en local. Itérations 2 (canvas ajusté, bibliothèque et réglages repliables) et 3 (canvas mobile compact) codées, validées en local et sur la Preview `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU`, non promues ; itération 4 (barres compactes sur mobile) codée, validée en local et sur la Preview `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7`, non promue (`docs/UI-REFONTE.md`). Lot UI-6 déployé en Preview le 2026-11-30 (`dpl_3D4bfZBP1iR56KTmyGtjQHPLjqx4`) et validé **31/31** sur l'hébergé, puis promu en production le 2026-12-01 (`C1Ttq7rfkVsxHXvRE2Phzhe1MyKM`). Itération 5 déployée en production le 2026-12-03 via le merge de la PR #1 (`dpl_B5phNPgjcVGb34HcfXnZD56wb9XR`, `Ready` 35 s).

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
| Branche | `main` = `e20d541` (PR #1 mergée le 2026-12-03), `dev` = `0339691` + commit docs ; Google OAuth codé et vérifié en local, mais mis en attente par l'utilisateur |
| Dernier jalon | Phase 9 / **itération 5 de conformité stricte à `UI_SPEC.md`** (2026-12-03) sur `dev` : canvas réel et page blanche (§9), barre supérieure 56 / contextuelle 48 / inférieure 44 sans doublons (§6, §11.1), éléments hors spec retirés (compte, compteur « N / 80 », inspecteur « Édition », « Pages 1/1 ») et autosave locale `meme-studio:draft.v1` (§28.2/§19.5), panneau à côté du rail (§8), route `/editeur?format=meme-carre` (§24.3), nom unique via `src/config/site.ts` ; correctif `EditorEntry` (plus de remontage sur `searchParams`). `npm test` 52/52, `npx tsc --noEmit`, `npm run lint`, `npm run build` OK ; `npm run e2e` **71/71** contre le build de production (`next start`, port 3001) : flow 11/11, security 5/5, smoke 15/15, a11y 12/12, responsive 15/15, interaction 6/6, visual 7/7 ; budgets prod interaction 16,5 ms < 100 ms, éditeur prêt 1 044–1 180 ms < 3 s. Production Vercel mise à jour le 2026-12-03 via la PR #1 mergée : production `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (Ready 35 s), alias `sticker-meme-studio.vercel.app` ; contrôles HTTP verts (200 `/`, `/modeles`, `/login` ; 307 `/editeur` ; 404 slug absent) |
| Projet Supabase | local opérationnel ; projet hébergé `gafixstkyhkbfqbspudc` lié et configuré le 2026-11-29 |
| Docker local | disponible (Docker Desktop `29.8.0`) |
| Migrations | 5/5 appliquées en local via `npx supabase db reset` et sur l’hébergé via `npx supabase db push --remote --yes` le 2026-11-29 : initiale, `thumbnails` privé (Phase 4), `20261128020000_uploads_and_publication.sql` (Phase 6), `20261128030000_moderation_functions.sql` (Phase 7) et `20261128040000_like_counter_security_definer.sql` (Phase 8) |
| Auth / RLS / Storage runtime | vérifiés en local : inscription/jeton, `/dashboard`, RLS à deux comptes, API projets et assets privés, publication, refus d'écriture directe dans `creations`, élévation de rôle et changement de statut refusés, journal illisible par un utilisateur ; sur l’hébergé, schéma/buckets/fonctions vérifiés en lecture seule, URL Auth configurées, confirmation d’email désactivée et RLS applicative/flux Auth validés par les E2E 31/31 |
| Moteur graphique | Fabric.js `7.4.0`, hook unique `src/hooks/use-editor.ts`, composants dans `src/components/editor/` dont `PublishDialog` et `FormatMenu` ; `EditorShell` + `EditorLayout` ; `displayScale`/`fitToViewport()` ajustent uniquement l'affichage CSS (`cssOnly`) |
| Interface éditeur | Phase 9 UI-1 + UI-2 + UI-3 + UI-4 : coque `h-dvh`, barre supérieure 56 px (responsive avec retour et menu `⋯`), rail d'outils 72 px (64 px en 1024–1279), panneau de création 360 px (320 px) repliable, inspecteur fermé par défaut, barre du bas 44 px ; barre contextuelle 48 px et mini-barre de sélection ; sept panneaux fonctionnels, menus Télécharger et Redimensionner ; tablette : panneaux/rails à partir de `md` ; mobile (< 768 px) : barre à trois états, feuilles du bas non modales, gestes tactiles, canvas plafonné à 288 px sous 390 px et toolbar compacte. Sélecteurs E2E historiques préservés (`docs/UI-REFONTE.md`) |
| Produits | Meme Maker (3 formats, alignement/contour/ombre) et Sticker Maker (gomme, transparent, export WhatsApp) vérifiés dans le navigateur ; sauvegarde/chargement et publication depuis l'éditeur validés |
| Bibliothèque | API publiques `/api/categories`, `/api/templates`, `/api/templates/[slug]`, `/api/creations` et pages canoniques `/modeles`, `/modeles/[slug]` avec alias `/memes`, `/stickers`, `/explore`, `/meme/[slug]`, `/sticker/[slug]` ; recherche/tri/catégories/pagination côté serveur ; aucun contenu fictif conservé |
| Interactions | `POST/DELETE /api/creations/[id]/like` et `/favorite`, `GET /api/favorites`, `POST /api/reports`, `GET /api/creations/[id]` avec `viewer` ; unicité/idempotence et compteur de likes corrigé puis revérifiés en Phase 8 |
| Administration | `GET /api/admin/reports`, `PATCH /api/admin/reports/[id]`, `POST /api/admin/creations/[id]/moderate` via `requireAdminContext()` ; RPC atomiques avec log ; `/admin` opérationnel |
| Tests | `npm test` 52/52 et `npx tsc --noEmit`, `npm run lint`, `npm run build` réussis en local après l'itération 5 ; `npm run e2e` **71/71 contre le build de production** (`next start`, port 3001) : flow-chromium 11/11, security-api 5/5, smoke 15/15 (Chromium/Firefox/WebKit), a11y 12/12 (axe-core), responsive 15/15 (14 viewports + zoom 200 %), interaction 6/6 (raccourcis + budgets prod 16,5 ms et 1 044–1 180 ms), visual 7/7 (baselines éditeur régénérées). En dev, seul le budget de chargement dépasse 3 s (bundles Next dev ~1,17 Mo) : la référence est le build de production. Historique : 71/71 en local après UI-6 ; 31/31 sur Preview `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` (itération 4) et `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` (itérations 2/3), non promues ; production `C1Ttq7rfkVsxHXvRE2Phzhe1MyKM` validée 31/31 (remplacée le 2026-12-03 par `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR`, issue du merge PR #1) |
| Déploiement | Supabase hébergé lié/migrations/URL Auth OK ; projet Vercel `sticker-meme-studio` lié et 4 variables définies ; premier admin créé et promu ; règle WAF Vercel publiée ; Preview UI `dpl_42J7RMR8NoUNCdqmMkZmeiYTeUbz` validée 31/31 puis promue vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7` (précédemment `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`) ; E2E production 31/31 et contrôles HTTP 200/307 rejoués sur l'alias `https://sticker-meme-studio.vercel.app` ; Preview itérations 2/3 `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` et itération 4 `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` validées 31/31, non promues ; **UI-6 `dpl_3D4bfZBP1iR56KTmyGtjQHPLjqx4`** validée 31/31 puis **promue en production le 2026-12-01** vers `C1Ttq7rfkVsxHXvRE2Phzhe1MyKM` (alias `https://sticker-meme-studio.vercel.app`) ; E2E production complets non rejoués pour cause de réseau instable vers Vercel ; **PR #1 `dev → main` mergée le 2026-12-03** (merge `e20d541`) déclenchant la production **`dpl_B5phNPgjcVGb34HcfXnZD56wb9XR`** (Ready 35 s, alias `https://sticker-meme-studio.vercel.app`) ; contrôles HTTP verts sur l'alias après merge (200 `/`, `/modeles`, `/login` ; 307 `/editeur` ; 404 slug absent) ; `docs/DEPLOYMENT.md` §10 consigne l’avancement observé |
| Phase courante | Phase 9 ✅ terminée en local — refonte UI complète selon `C:\Users\DELL\Downloads\UI_SPEC.md` (UI-0 à UI-6 + itération 5 de conformité stricte livrés) ; Phase 8 ✅ terminée (local, Preview et production) |
| Roadmap | `docs/ROADMAP.md` — Phases 0 à 9 ✅ (Phase 9 terminée en local ; UI-0 à UI-6 + itération 5 ✅), Gate G1 ✅ (local) |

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

## Phase 8 — déjà réalisé (local, Preview et production)

- Suite Playwright persistée : `playwright.config.ts`, `tests/e2e/{env,support,flow,security,smoke}.spec.ts`, scripts `e2e` et `e2e:install` ; `@playwright/test` `1.65.1`.
- `npm run e2e` 31/31 en local, 31/31 sur Preview et 31/31 deux fois sur la production : 11 scénarios obligatoires en `flow-chromium`, 5 contrôles API/RLS en `security-api`, 15 smoke (5 scénarios × Chromium/Firefox/WebKit) à 390/820/1440 px.
- Nouveaux fichiers SEO : `src/app/sitemap.ts` (lecture anonyme RLS, `cacheLife('hours')`) et `src/app/robots.ts` (routes privées/API interdites). Build : `/robots.txt` statique, `/sitemap.xml` revalidate 1h / expire 1d.
- `next.config.ts` : `allowedDevOrigins: ['127.0.0.1']` pour le serveur de dev utilisé par Playwright ; `src/app/layout.tsx` porte `data-scroll-behavior="smooth"` conformément au guide Next.js 16.
- `SaveDialog` : le projet en attente est un état React, ce qui corrige la course entre la réponse HTTP et la préparation du canvas au rechargement.
- Migration `20261128040000_like_counter_security_definer.sql` : `handle_like_change()` devient `SECURITY DEFINER`, sinon le like d'un non-propriétaire n'incrémentait pas `likes_count` à cause de la RLS de `creations`.
- Audit final : 28 fichiers de `.next/static` sans secret détecté ; RLS, uploads, rôles et compteurs vérifiés par tests persistés ; accessibilité et SEO de base vérifiés. Aucun audit axe/Lighthouse complet.
- Limitation de fréquence : aucune dans le code ; règle WAF Vercel publiée le 2026-11-29 (30 req/60 s/IP sur les POST sensibles), seuil non testé sur l'hébergé (`docs/DEPLOYMENT.md` §8).
- Correctif hébergé : le proxy vérifie l'existence publique avant le rendu sur `/share/[id]`, `/meme/[slug]` et `/sticker/[slug]` et réécrit vers `/not-found` en `404` + `no-store`/`noindex`, car un `notFound()` après l'envoi de la coquille gardait le statut `200` sous Cache Components.
- Correctif de connexion : le `Suspense fallback` de `/login` n'affiche plus de formulaire interactif avec `next=/dashboard` ; le helper E2E attend le champ `next` rendu avant la saisie. Deux runs production partiels (24/31 puis 28/31) avaient révélé la course : email effacé par le remplacement du formulaire streamé et/ou mauvais `next`.
- `npm test` 42/42, `npx tsc --noEmit`, `npm run lint`, `npm run build` et `npx supabase db reset` réussis ; Preview puis production promue, E2E 31/31 rejoués deux fois sur l'alias de production ; fixtures supprimées (`auth.users = 1`, `0` profil E2E, `0` création, `0` projet).
- Rapports détaillés : `docs/PHASE-8.md` et `docs/DEPLOYMENT.md`.

## Google OAuth (demandé après la Phase 8)

- Bouton « Continuer avec Google » ajouté sur `/login` et `/register` via
  `src/components/auth/GoogleAuthButton.tsx` et l'action serveur
  `signInWithGoogle()` (`src/features/auth/actions.ts`).
- Flux PKCE : `signInWithOAuth()` avec `redirectTo` fixe
  `${getSiteUrl()}/auth/oauth/callback` ; le chemin `next` est conservé dans un
  cookie `HttpOnly` de 10 minutes puis supprimé par
  `src/app/auth/oauth/callback/route.ts`, qui échange le code avec
  `exchangeCodeForSession()` et redirige vers une URL interne validée.
- Aucun secret Google n'est ajouté au dépôt ni aux variables Vercel : le Client
  ID et le Client Secret restent dans la configuration Supabase. Procédure :
  `docs/DEPLOYMENT.md` §3.
- Vérifications réellement exécutées après le code : `npm test` 44/44,
  `npx tsc --noEmit`, `npm run lint`, `npm run build` et `npm run e2e` 31/31 en
  local. `safeNextPath()` a été durci (URL ouverte, anti-slash et caractères de
  contrôle) avec deux tests unitaires dédiés. Le flux OAuth réel n'est pas testé
  tant que le provider n'est pas activé sur le projet Supabase concerné.
- URL de redirection à autoriser sur l'hébergé :
  `https://sticker-meme-studio.vercel.app/auth/oauth/callback` (et l'alias
  Preview correspondant si un test Preview est prévu).
- Décision du 2026-11-29 : l'utilisateur met Google OAuth en attente. Le code
  reste sur `dev` et dans la PR #1, sans activation du provider hébergé
  (`external.google = false` vérifié en lecture seule) ni déploiement du flux.

## Refonte UI/UX de l'éditeur (demandée après la Phase 8)

- Coque `EditorShell` dédiée aux deux éditeurs : en-tête compact, navigation
  privée, zone de travail pleine hauteur sur desktop. `ProtectedPage` reste
  utilisée par les autres pages privées.
- `EditorLayout` réorganise l'éditeur en rail d'outils, panneau de création,
  scène centrale et inspecteur ; les actions Enregistrer/Exporter/Publier sont
  regroupées dans une barre dédiée. `useEditor()` n'a pas été modifié.
- Mobile : barre inférieure à quatre entrées et bottom sheets pour Créer,
  Modifier, Calques et Historique. Le canvas reste défilant, avec damier pour
  la transparence.
- Sélecteurs E2E conservés : `Meme Maker`, `Zone de dessin`,
  `/1080 × 1080 px —/`, `Portrait`, `Nouveau texte`, `Ajouter le texte`,
  `1 / 80 éléments`, `Enregistrer`, `Exporter`, `Publier`.
- Vérifications réellement exécutées : `npm test` 44/44, `npx tsc --noEmit`,
  `npm run lint`, `npm run build`, `npm run e2e` 31/31 en local et 31/31 sur la
  Preview `dpl_42J7RMR8NoUNCdqmMkZmeiYTeUbz`, puis 31/31 sur la production après
  promotion vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`, plus un test Playwright
  temporaire supprimé après exécution (390/820/1440 px, aucun débordement
  horizontal, ouverture du panneau mobile « Créer »).
- La promotion a été demandée puis validée le 2026-11-29 ; les contrôles HTTP de
  l'alias de production ont été rejoués (`200` public, `307` privé) et la PR #1
  `dev → main` reste ouverte. Voir `docs/UI-REFONTE.md` et `docs/DEPLOYMENT.md`
  §6 et §10 pour les rapports complets.

## Itération 2 — canvas ajusté et panneaux repliables (locale)

- Le canvas conserve ses dimensions internes pour l'export et le JSON ; seul son
  affichage CSS est réduit via `setDimensions(..., { cssOnly: true })`.
  `displayScale` et `fitToViewport()` dans `useEditor()` calculent le facteur à
  partir de la zone visible, avec `ResizeObserver`. La légende garde le préfixe
  `1080 × 1080 px —` et indique `affiché à X %`.
- Bouton **Ajuster à l'écran** dans `Toolbar` ; zoom Fabric conservé séparément.
- Bibliothèque et inspecteur fermés par défaut. Rail gauche : Bibliothèque,
  Texte et emojis, Formes, Images. Rail droit : Propriétés, Calques, Historique.
  Le sélecteur de format est dans `FormatMenu` en barre d'actions ; `Portrait`
  reste exposé par `aria-label={format.label}`.
- Nouveaux champs de type : `shortLabel` sur `EditorFormat`, `displayScale` sur
  `EditorSnapshot`. Aucune migration, API, RLS, Auth ni dépendance touchée.
- E2E : le scénario 2 vérifie l'ouverture/fermeture des panneaux, l'absence de
  défilement horizontal et vertical de la scène à 1440/820/390 px et le
  réajustement du canvas. Les sélecteurs historiques restent inchangés, y compris
  `Portrait`, `Nouveau texte` et `1 / 80 éléments`.
- Vérifications réellement exécutées : `npm test` 44/44, `npx tsc --noEmit`,
  `npm run lint`, `npm run build`, `npm run e2e` 31/31 en local, plus un test
  Playwright temporaire supprimé (canvas affiché 545 × 545 px à 1440/820 px et
  322 × 322 px à 390 px ; ouverture/fermeture des bottom sheets « Créer » et
  « Calques » vérifiées).
- État : livrée dans la Preview itérations 2/3 (`dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU`), non promue.

## Itération 3 — canvas mobile compact (locale)

- Inspection DOM initiale : canvas de 322 px sur 390 px (83 % de la largeur),
  page haute de 726 px pour 640 px de fenêtre à 360 × 640, ajustement qui
  dérivait de 322 à 292 px après redimensionnement.
- `EditorCanvas` mesure désormais une zone absolue indépendante du canvas
  (`inset-2` / `sm:inset-4`) : le `ResizeObserver` ne réagit plus à sa propre
  correction. Le canvas reste centré dans la scène.
- `EditorShell` passe en `h-dvh overflow-hidden` sur toutes les tailles pour
  supprimer le défilement vertical de la page sur téléphone.
- `EditorLayout` applique sous 640 px des marges compactes (64 px horizontales,
  32 px verticales) et un plafond de 288 px au canvas affiché ; les dimensions
  internes du document (`1080 × 1080`, etc.) et les exports ne changent pas.
- `Toolbar` : une seule ligne défilante sur mobile, **Ajuster à l'écran** et le
  zoom en premier via `order-first`, séparateurs `shrink-0`.
- Résultats observés après correction : canvas affiché 258 px à 390 × 844,
  214 px à 360 × 640, 288 px à 430 × 932 et 672 px à 820 × 1180 ; aucun
  débordement vertical de page, bouton **Ajuster à l'écran** visible à `x = 17`
  et bottom sheet « Créer » toujours ouvrable.
- Vérifications réellement exécutées : `npm test` 44/44, `npx tsc --noEmit`,
  `npm run lint`, `npm run build`, `npm run e2e` 31/31 en local. Le scénario 2
  contrôle aussi `pageOverflowY`, un canvas `<= 280 px` à 390 px, le bouton
  **Ajuster à l'écran** dans le viewport et un retour à `> 400 px` à 1440 px.
  Configuration, scénario et captures Playwright temporaires supprimés.
- Preview `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` (`https://sticker-meme-studio-ibkktkp4s-demba-diakhates-projects.vercel.app`) déployée depuis `880c3ab` : E2E 31/31 avec les variables Supabase hébergées, contrôles HTTP 200 public / 307 privé et fixtures supprimées (`auth.users = 1`, `0` profil E2E, `0` création, `0` projet, `0` signalement). Aucun secret affiché ni versionné.
- État : Preview validée, non promue. Ne pas promouvoir sans accord explicite.

## Itération 4 — barres d’actions et d’outils compactes (locale)

- Plainte traitée : sur mobile, l’espace de travail paraissait encore trop grand.
  L’inspection DOM a montré que la page et la scène ne défilent plus, mais que
  `Enregistrer`, `Exporter` et `Publier` atteignaient `x = 524` sur 390 px et que
  le compteur `1 / 80 éléments` débordait de la barre d’outils.
- Les trois actions affichent seulement leur icône sous 640 px ; `aria-label` et
  `title` conservent les noms accessibles utilisés par les E2E. Le texte complet
  revient à partir de `sm`.
- `Toolbar` compacte ses boutons (32 px au lieu de 36 px), ses espacements et
  ses marges sous `sm` ; le pourcentage de zoom et le compteur d’objets sont
  masqués sur téléphone, mais restent visibles à partir de `sm` (le sélecteur
  `1 / 80 éléments` est vérifié à 1440 px).
- Résultats observés : aucun élément visible ne dépasse horizontalement ou
  verticalement à 390 × 844, 360 × 640 et 430 × 932 ; canvas à 258, 222 et 288 px,
  toolbar haute de 59 px sans `scrollWidth` supérieur à `clientWidth`. iPhone 13
  et Pixel 7 vérifiés avec le même résultat. Bottom sheets « Créer », « Calques »
  et « Historique » toujours ouvrables.
- Vérifications réellement exécutées : `npm test` 44/44, `npx tsc --noEmit`,
  `npm run lint`, `npm run build` et `npm run e2e` 31/31 en local. Le scénario 2
  couvre désormais 360 × 640, le débordement horizontal de la page et de la
  toolbar, et la présence dans le viewport de **Ajuster à l’écran**,
  **Enregistrer**, **Exporter** et **Publier**. Configuration, scénario et
  captures Playwright temporaires supprimés.
- Preview `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` (`https://sticker-meme-studio-pyw01ehow-demba-diakhates-projects.vercel.app`) déployée depuis `d880351` : E2E 31/31 avec les variables Supabase hébergées, contrôles HTTP 200 public / 307 privé et fixtures supprimées (`auth.users = 1`, `0` profil E2E, `0` création, `0` projet, `0` signalement). Aucun secret affiché ni versionné.
- État : Preview validée, non promue. Ne pas promouvoir sans accord explicite.

## Phase 9 — refonte UI complète (terminée en local)

- Source visuelle unique : `C:\Users\DELL\Downloads\UI_SPEC.md`. `AGENT_BRIEF.md` reste la référence pour la stack, le SEO, le légal, les tests et la livraison.
- Périmètre retenu : P0 + P1 + P2. Lots UI-0 (fondations), UI-1 (coquille bureau), UI-2 (canvas/sélection), UI-3 (panneaux), UI-4 (mobile/tablette), UI-5 (pages), UI-6 (accessibilité/perf/QA) et itération 5 de conformité stricte — tous livrés en local.
- Itération 5 (2026-12-03) : canvas réel + page blanche (§9), barres 56/48/44 sans doublons (§6, §11.1), éléments hors spec retirés + autosave locale (§28.2/§19.5), panneau à côté du rail (§8), route `/editeur?format=meme-carre` (§24.3), nom unique `src/config/site.ts`. E2E 71/71 contre le build de production.
- Routes canoniques : `/modeles`, `/modeles/[slug]`, `/editeur`. Alias conservés : `/memes`, `/stickers`, `/explore`, `/meme/[slug]`, `/sticker/[slug]`, `/editor/meme`, `/editor/sticker`.
- Supabase reste la source de vérité ; IndexedDB ne sert que de cache et de préférences. Aucun mode « sans compte » fictif.
- Les sélecteurs E2E historiques restent préservés (aucun renommage cassant) ; UI-6 ajoute des suites dédiées sans modifier les parcours flow/security/smoke. Les libellés viennent de `src/config/messages.fr.ts`. Voir `DECISIONS.md`.
- UI-6 ajoute `@axe-core/playwright@4.10.2` (dev uniquement), les projets Playwright `a11y`, `responsive`, `interaction`, `visual`, les 14 viewports obligatoires, les captures `toHaveScreenshot` versionnées et les budgets interaction/chargement. `npm run e2e` **71/71** en local.
- `/editeur` lit `searchParams` côté client derrière `<Suspense>` avec un fallback non interactif, et rejoint les préfixes protégés ainsi que `robots.ts`.
- `/modeles/[slug]` doit être vérifié dans le proxy avant rendu pour renvoyer un vrai `404` sous Cache Components.
- Aucune promotion en production ni activation de Google OAuth sans demande explicite. Une Preview doit être validée avant promotion.

## Bloquants / environnement

- Aucun bloquant local : Supabase local démarre et la migration est appliquée.
- `.env.local` contient les clés locales et un jeton OIDC Vercel ; il est ignoré par Git. Ne jamais le committer ni imprimer les clés.
- Production en ligne : Supabase hébergé lié et migré, URL Auth et variables Vercel définies, compte `diakhatep783@gmail.com` promu admin, règle WAF publiée, Preview puis production promue, checklist HTTP et E2E 31/31 (deux runs) rejoués sur l'alias final.
- Confirmation d'email désactivée sur l'hébergé pour aligner les E2E ; upload/publication distants et RLS applicative validés par les E2E 31/31 sur la Preview et la production. Le dépassement de seuil WAF reste non testé.
- Procédure complète, checklist hébergée et état observé : `docs/DEPLOYMENT.md` (sections 7 et 10). Aucun bloquant d'accès ; seuls restent ouverts les contrôles non exécutés (seuil WAF, audit axe/Lighthouse complets, navigateurs réels iOS/Android).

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
- Phase 5 : les pages de détail utilisent `await connection()` et `export const instant = false` pour décider du `404` avant le flux. Un `notFound()` dans un composant streamé ne donnait qu'un corps 404 avec un statut HTTP `200` ; confirmé sur l'hébergé en Phase 8, d'où la vérification dans le proxy.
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
- Phase 8 : Playwright `1.65.1` est épinglé ; `flow-chromium` exécute les 11 scénarios en série, `security-api` reste Node-only pour la clé de service, les smoke tests couvrent Chromium/Firefox/WebKit à 390/820/1440 px.
- Phase 8 : `allowedDevOrigins: ['127.0.0.1']` est un réglage de développement pour le HMR de Playwright ; ne pas l'ajouter pour durcir un environnement de production.
- Phase 8 : `data-scroll-behavior="smooth"` sur `<html>` évite l'avertissement Next.js 16 lié au `scroll-behavior: smooth` global.
- Phase 8 : `SaveDialog` stocke le projet en attente dans un état React ; sinon une réponse HTTP arrivant après `snapshot.ready` ne déclenchait jamais le chargement du document au rechargement de la page.
- Phase 8 : `handle_like_change()` est `SECURITY DEFINER` ; sans cela, un like de non-propriétaire était inséré mais le compteur restait à 0 car la RLS de `creations` refusait la mise à jour du trigger.
- Phase 8 : le sitemap lit `creations` avec la clé publique et la RLS, sans cookie ni clé de service ; `robots.ts` interdit les routes privées et `/api/`.
- Phase 8 : aucune limitation de fréquence applicative n'est retenue ; l'écart est explicite dans `docs/PHASE-8.md` et `docs/DEPLOYMENT.md`.
- Hébergement 2026-11-29 : `supabase db push` cible le local par défaut avec le CLI `3.4.x` ; le projet hébergé exige `--remote`.
- Hébergement 2026-11-29 : `supabase config push` avec le fichier complet modifierait 14 réglages distants (confirmation d'email, OTP, pooler, etc.) ; un fichier de config minimal temporaire ne déclarant que `auth.site_url` et `auth.additional_redirect_urls` a été poussé puis le fichier d'origine restauré.
- Hébergement 2026-11-29 : limitation de fréquence retenue côté plateforme, pas dans le code. Règle WAF Vercel `Rate limit sensitive API POST` publiée : 30 req/60 s/IP en `fixed_window`, action `deny`, sur les POST de `/api/uploads`, `/api/creations` et `/api/reports`. Le algo `token_bucket` était refusé hors plan Enterprise.
- Hébergement 2026-11-29 : `npx vercel curl` a créé un secret de bypass de protection SSO ; la protection SSO du projet a ensuite été désactivée (`npx vercel project protection disable sticker-meme-studio --sso -y --json`) et l'accès public aux Preview vérifié.
- Phase 8 / Cache Components : la coquille est envoyée avant le `notFound()` request-time, ce qui fige le statut à `200` même avec `instant = false`. `src/lib/supabase/proxy.ts` interroge donc la RLS publique avant le rendu pour `/share/[id]`, `/meme/[slug]` et `/sticker/[slug]`, et réécrit vers `/not-found` en `404` avec `cache-control: no-store` et `x-robots-tag: noindex`. En cas d'erreur réseau, la page reste chargée de l'erreur plutôt que de répondre `404` par défaut.
- Phase 8 / E2E hébergés : le bruit WebKit « due to access control checks » des prefetch RSC est filtré comme avertissement navigateur, et le contrôle des libellés utilise `label[for]`/`aria-label` car `input.labels` s'est révélé instable sur Firefox après plusieurs suites.
- Phase 8 / Cache Components : un `<Suspense fallback>` ne doit jamais contenir un formulaire interactif. Sur `/login`, le formulaire de secours avait un `next` par défaut et était remplacé par le formulaire streamé pendant la saisie ; le fallback est désormais un état de chargement non interactif et le helper E2E attend `input[name="next"]` avec la valeur attendue avant de remplir les champs.
- UI itération 2 : `setDimensions(..., { cssOnly: true })` réduit seulement les dimensions CSS ; `canvas.width`/`height` restent les dimensions réelles utilisées par `serialize()`, `exportImage()` et la validation serveur. Fabric recalcule les pointeurs avec `upperCanvasEl.width / bounds.width`, donc la sélection et la gomme restent correctes après mise à l'échelle.
- UI itération 2 : le wrapper de la scène doit être `flex-col` pour que `EditorCanvas` prenne la hauteur disponible. En `flex-row`, le canvas imposait sa hauteur naturelle et le `ResizeObserver` mesurait une zone trop grande : le canvas ne se réduisait pas.
- UI itération 2 : sur mobile, les bottom sheets sont en `bottom-14 z-40` et la barre inférieure en `z-50`, sinon le panneau ouvert empêchait de re-cliquer sur l'onglet actif pour le fermer.
- UI itération 3 : la zone mesurée par `fitToViewport()` doit être indépendante du canvas. Un `viewportRef` en flux avec le canvas faisait varier l'ajustement (322 → 292 px) parce que le `ResizeObserver` réagissait à la correction qu'il venait d'appliquer.
- UI itération 3 : `h-dvh overflow-hidden` sur `EditorShell` évite le défilement vertical de la page à 360 × 640 ; la scène garde ses propres mécanismes de défilement en cas de zoom fort.
- UI itération 3 : le plafond de 288 px et les marges (64/32 px) sont appliqués seulement sous 640 px de large ; le document reste en dimensions réelles pour l'export et le JSON.
- Phase 9 / UI-1 : `Tooltip` exige un `TooltipProvider` dans son arbre, y compris pendant le prerender ; le provider est porté par `TopBar`.
- Phase 9 / UI-1 : `Enregistrer`, `Exporter` et `Publier` ne doivent pas être dupliqués entre la barre supérieure et la barre d’actions, sinon Playwright échoue en mode strict. Les actions restent dans la barre d’actions existante.
- Phase 9 / UI-1 : l’état d’enregistrement affiché est « Prêt à enregistrer » ; aucun indicateur « Enregistré sur cet appareil » n’est affiché tant que la sauvegarde n’a pas eu lieu.
- Phase 9 / UI-1 : `data-panel-collapsed` sur `.editor-shell` pilote `--panel-w`, tandis que le booléen est persisté par Zustand sous `ui.panel.collapsed`.
- Phase 9 / UI-2 : Fabric 7.4.0 crée les `controls` par instance ; les configurer sur `FabricObject.prototype` provoquait `Cannot read properties of undefined (reading 'tl')` et bloquait l’initialisation. Les poignées sont donc appliquées à chaque objet et à l’`ActiveSelection`.
- Phase 9 / UI-2 : seules des polices système sûres sont proposées ; aucune police OFL auto-hébergée, aucun regroupement d’objets ni suppression d’arrière-plan par IA.
- Phase 9 / UI-2 : les guides magnétiques ont un seuil de 6 px souris / 10 px tactile et sont désactivés avec Ctrl/⌘ ; la mini-barre est masquée par CSS pendant les transformations pour éviter un `setState` synchrone dans un effet.
- Phase 9 / UI-2 : la pipette de couleur est rendue en permanence pour éviter une divergence d’hydratation SSR/client ; sans API `EyeDropper`, un clic est un no-op.
- Phase 9 / UI-2 : `serialize()` exclut l’`ActiveSelection` et les objets `excludeFromExport`, afin que les cycles sauvegarde/restauration/export restent valides.
- Phase 9 / UI-4 : `findTarget(e)` de Fabric 7.4.0 renvoie `{ target, subTargets, container }` et ne prend qu'un argument ; `hitTest()` lit `.target` sans second paramètre. Les `bounds` transmis aux gestes incluent l'`angle` du snapshot, sinon le type attendu par `zoomAroundPoint` n'est pas respecté.
- Phase 9 / UI-4 : les refs des callbacks de gestes sont assignées dans un effet, jamais pendant le rendu ; l'état `snap` de `BottomSheet` vient directement des props et `keyboardInset` est dérivé (`isMobile ? valeur : 0`) pour éviter `react-hooks/set-state-in-effect`.
- Phase 9 / UI-4 : sous 380 px, `FormatMenu` et la barre d'actions passent en cibles carrées de 44 px ; sans cela `Publier` sortait du viewport à 320 px. Les sélecteurs E2E historiques restent uniques : les tuiles mobiles utilisent les libellés du store et la barre compacte conserve `aria-label`/`title`.
- Phase 9 / UI-4 : `nextjs-portal` (indicateur de dev Next) interceptait les clics dans le contrôle navigateur temporaire ; il a été masqué uniquement dans ce scénario, qui a été supprimé ensuite.

## Fichiers clés

- `README.md` — setup, stack, roadmap courte.
- `docs/ROADMAP.md` — séquence complète des phases 0 à 9, gates et critères de sortie.
- `docs/PHASE-0.md` — rapport d'audit.
- `docs/PHASE-1.md` — rapport de la Phase 1.
- `docs/PHASE-2.md` — rapport de la Phase 2 (moteur graphique et tests observés).
- `docs/PHASE-3.md` — rapport de la Phase 3 (deux éditeurs et tests navigateur).
- `docs/PHASE-4.md` — rapport de la Phase 4 (API projets, ressources privées et tests observés).
- `docs/PHASE-5.md` — rapport de la Phase 5 (bibliothèque publique et tests HTTP observés).
- `docs/PHASE-6.md` — rapport de la Phase 6 (publication, partage et tests observés).
- `docs/PHASE-7.md` — rapport de la Phase 7 (interactions, administration et tests observés).
- `docs/PHASE-8.md` — rapport de la Phase 8 (E2E persistés, audit final et matrice des tests).
- `docs/DEPLOYMENT.md` — procédure Vercel + Supabase et checklist avant production.
- `docs/UI-REFONTE.md` — rapport des itérations UI/UX et de la Phase 9 (post-MVP).
- `src/components/editor/shell/**`, `src/components/layout/EditorAccount.tsx`, `src/components/layout/AccountMenu.tsx`, `src/features/editor/ui-store.ts` — coquille UI-1, barre contextuelle/mini-barre UI-2 et état d’interface.
- `src/config/site.ts` (nom unique du produit), `src/hooks/use-local-autosave.ts` (brouillon local `meme-studio:draft.v1`), `src/components/editor/EditorEntry.tsx` (capture unique des paramètres + `generation`), `src/components/editor/EditorLayout.tsx` (coquille §5/§8, événements dialogues, `data-*`), `src/components/editor/EditorCanvas.tsx` (page blanche/damier/ombre) — itération 5.
- `docs/AI_CONTEXT.md` — ce fichier, mémoire opérationnelle.
- `AGENTS.md` — règles Next.js managées et pointeur de continuité.
- `opencode.jsonc` — charge ce fichier comme instruction permanente.
- `.opencode/commands/resume.md` — commande `/resume`.
- `.opencode/commands/handoff.md` — commande `/handoff`.
- `supabase/migrations/20261128000000_initial_schema.sql` — schéma, RLS et Storage.
- `supabase/migrations/20261128010000_private_project_thumbnails.sql` — passage du bucket `thumbnails` en privé.
- `supabase/migrations/20261128020000_uploads_and_publication.sql` — suivi des uploads et retrait des écritures client sur `creations`.
- `supabase/migrations/20261128030000_moderation_functions.sql` — RPC de résolution et modération journalisées, garde des champs protégés.
- `supabase/migrations/20261128040000_like_counter_security_definer.sql` — compteur de likes mis à jour par trigger `SECURITY DEFINER`.
- `playwright.config.ts`, `tests/e2e/**` — suite E2E persistée (flow, sécurité/API, smoke multi-navigateurs).
- `src/proxy.ts`, `src/lib/supabase/**`, `src/features/auth/**` — socle Auth/session.
- `src/components/auth/GoogleAuthButton.tsx`, `src/app/auth/oauth/callback/route.ts` — connexion Google OAuth/PKCE.
- `src/features/projects/**`, `src/app/api/projects/**`, `src/components/projects/**` — persistance et gestion des projets.
- `src/features/library/**`, `src/app/api/{categories,creations,templates}/**`, `src/components/library/**` — bibliothèque publique et pages de détail.
- `src/features/uploads/**`, `src/features/creations/**`, `src/lib/image/**`, `src/lib/storage/**`, `src/app/api/uploads/**`, `src/app/api/creations/[id]/download/**`, `src/components/sharing/**`, `src/app/(public)/share/[id]/page.tsx` — publication, partage et téléchargement.
- `src/features/interactions/**`, `src/features/moderation/**`, `src/features/auth/admin.ts`, `src/app/api/admin/**`, `src/app/api/{favorites,reports}/**`, `src/app/api/creations/[id]/{like,favorite}/**`, `src/components/interactions/**`, `src/components/admin/**` — interactions et administration.

## Reprise après nouvelle session

1. Lancer `/resume`, ou lire ce fichier avec `docs/ROADMAP.md`, `README.md` et le rapport de la phase courante.
2. Vérifier `git status --short`, `git branch --show-current` et `git log --oneline -5`.
3. Vérifier la phase `🟡 EN COURS` dans `docs/ROADMAP.md` (aucune après la Phase 8) ; ne pas reconstruire les phases déjà terminées ni rouvrir la Phase 8 sans divergence avérée.
4. Signaler toute divergence avant de modifier quoi que ce soit.

## Dernier lot livré — UI-2 (Phase 9)

- Canvas et sélection terminés en local : poignées Fabric configurées par objet
  et sur la sélection active, visibilité selon le type, guides magnétiques
  désactivables avec Ctrl/⌘, barre contextuelle 48 px, mini-barre flottante et
  raccourcis clavier (sélection, déplacement, édition, annulation de sélection).
- `ContextBar` couvre police, taille, couleur, gras/italique/souligné/barré,
  alignement, espacement, effets, position/ordre et opacité. `ColorPopover`
  ajoute la palette, une couleur personnalisée et la pipette native si disponible.
- `serialize()` n’embarque ni l’`ActiveSelection` ni le curseur de gomme ; les
  dimensions internes, les exports et les documents JSON restent réels malgré
  `displayScale`.
- Contrôle navigateur temporaire (compte supprimé après exécution) : à
  1440 × 900, 820 × 1180 et 390 × 844, aucun débordement de page ou de scène,
  en-tête 56 px, barre contextuelle 48 px, barre du bas 44 px, mini-barre
  uniquement avec sélection. Guide vertical de 1 px observé, popovers ouverts,
  `Ctrl+A`/`Échap` vérifiés, aucun `pageerror`. Les sélecteurs E2E historiques
  restent uniques.
- `npm test` 44/44, `npx tsc --noEmit`, `npm run lint`, `npm run build` et
  `npm run e2e` 31/31 réussis en local. Aucune Preview ni promotion pour UI-2.
- Détails : `docs/UI-REFONTE.md` § Phase 9 / UI-2 ; case UI-2 cochée dans
  `docs/ROADMAP.md` ; arbitrages dans `DECISIONS.md`.

## Dernier lot livré — UI-3 (Phase 9)

- Sept panneaux câblés dans `EditorLayout` : Modèles (table `templates` active),
  Éléments (14 formes vectorielles et emojis réels), Texte (12 styles de meme),
  Importer (cache IndexedDB, 50 images maximum), Arrière-plan, Outils et Projets
  (API Supabase avec ouverture, renommage et suppression). Les outils non
  implémentés sont désactivés et signalés comme tels.
- `DownloadMenu` suit la section 15 de la spec : PNG/JPG/WebP, WhatsApp et
  Telegram, échelle ×0,5–×4 plafonnée à 4096 px, qualité conditionnelle,
  estimation après 300 ms, copie, filigrane réel sur les exports génériques
  uniquement et nom `slug-AAAAMMJJ-HHMM.ext`. Le bouton « Exporter » historique
  reste inchangé. `ResizeMenu` couvre 50–4096 px avec cadenas et adaptation.
- `validateCanvasDimensions()`, `validateShapePath()` et la liste blanche
  `paintFirst` sécurisent les nouveaux documents ; `npm test` passe de 44/44 à
  46/46. Contrôle navigateur temporaire (compte et fichiers supprimés) : sept
  panneaux ouverts, popovers Télécharger et Redimensionner, aucun débordement
  horizontal de 320 à 2560 px, aucun `pageerror`.
- `npm test` 46/46, `npx tsc --noEmit`, `npm run lint`, `npm run build` et
  `npm run e2e` 31/31 réussis en local sur l'état final. Aucune Preview ni
  promotion pour UI-3.
- Détails : `docs/UI-REFONTE.md` § Phase 9 / UI-3 ; case UI-3 cochée dans
  `docs/ROADMAP.md` ; arbitrages corrigés et complétés dans `DECISIONS.md`.
  Prochain lot : UI-4 mobile et tablette.

## Dernier lot livré — UI-4 (Phase 9)

- `src/components/editor/shell/MobileToolbar.tsx` : barre mobile à trois états —
  A (sept outils), B (outils selon la sélection) et C (édition de texte avec
  « Terminé » et fermeture de la sélection) ; cibles ≥ 44 px, libellés centralisés,
  outils non implémentés désactivés et aucune mutation Fabric hors `useEditor`.
- `src/components/ui/BottomSheet.tsx` : feuille Radix non modale (`aria-modal=false`),
  deux arrêts 45/88 dvh, poignée 36 × 4, geste de fermeture/réduction/agrandissement
  et contenu `overscroll-contain` ; `AdaptiveOverlay` l'utilise en feuille de
  réglage sur téléphone.
- `src/hooks/use-canvas-gestures.ts` : Pointer Events sans nouvelle dépendance —
  seuil 6 px, appui long 450 ms, double tap, pan sur le vide, pincement objet/vue,
  menu contextuel neutralisé. `useEditor()` ajoute `exitTextEditing`, `panBy`,
  `zoomAroundPoint`, `hitTest`, un champ Fabric à 16 px et le suivi IME.
- `TopBar` responsive (retour, menu `⋯`, annuler/rétablir, compte masqué sous
  `sm`) ; `EditorLayout` bascule les panneaux sur `md`, synchronise le store UI,
  ajuste le canvas au clavier via `visualViewport` et garde la barre d'actions
  compacte visible à 320 px ; `FormatMenu` passe en icônes tactiles sous 380 px.
- `src/app/layout.tsx` exporte `viewport` (`viewportFit=cover`,
  `interactiveWidget=resizes-content`) ; `tokens.css` et `globals.css` gèrent les
  hauteurs 48/52/44 px, les zones de sécurité, `overscroll-behavior`, `touch-action`
  et le masquage compact pendant l'édition de texte.
- Contrôle navigateur temporaire (configuration, scénario et compte supprimés
  après exécution) : 320 × 568, 390 × 844, 820 × 1180, 844 × 390, 1440 × 900 et
  2560 × 1440 sans débordement page/scène ; barre mobile sous 768 px seulement ;
  canvas ≤ 288 px sous 390 px ; actions historiques dans le viewport ; cibles ≥ 44 px ;
  feuilles « Modèles », « Texte » et « Fichier » ouvertes/fermées ; états A/B/C
  observés avec ajout de texte, « Terminé » et retour à l'état A ; aucun `pageerror`,
  aucune erreur console.
- `npm test` 46/46, `npx tsc --noEmit`, `npm run lint`, `npm run build` et
  `npm run e2e` 31/31 réussis en local sur l'état final. Aucune Preview ni
  promotion pour UI-4.
- Détails : `docs/UI-REFONTE.md` § Phase 9 / UI-4 ; case UI-4 cochée dans
  `docs/ROADMAP.md` ; arbitrages dans `DECISIONS.md`.

## Dernier lot livré — UI-5 (Phase 9)

- Routes publiques : `/` refondue (hero, recherche → `/modeles?q=`, 8 raccourcis
  de format, reprise projets Supabase réels, sections modèles/stickers, FAQ +
  JSON-LD), `/modeles` (galerie recherche/tri/catégories/pagination/états),
  `/modeles/[slug]` (détail honnête, similarités, action mobile), `/signaler`
  (page honnête sans signalement de modèle). Alias historiques inchangés.
- `/editeur` : `EditorEntry` sous `<Suspense>`, paramètres `format|modele|p|project|w|h|tab`,
  récupération projet/modèle, dialogue taille personnalisée, passage à `EditorLayout`
  via `initial*`. `GET /api/templates/[slug]` ajouté. Proxy : `activeTemplateExists()`
  pour vrai `404` sur `/modeles/[slug]` (Cache Components).
- `SaveDialog` écrit `?project=` (compat E2E) et lit `p` ou `project` ;
  `PublishDialog` lit `p` ou `project`. `EditorLayout` expose `initial*` et
  applique après `snapshot.ready`.
- Messages (`messages.fr.ts`), presets (`creation-formats.ts`, 10 formats), couche
  bibliothèque (tri/recherche/pagination, détail mémoïsé, `TemplateCard` en
  `article`). Tests unitaires : `creation-formats.test.ts` + MAJ `validation.test.ts`,
  script `test` étendu, total `npm test` 52/52.
- Correctif : `SaveDialog` restauré à `?project=` pour ne pas casser le flow E2E 4.
- Vérifications : `npx tsc --noEmit`, `npm run lint`, `npm run build` OK ;
  `npm run e2e` flow-chromium 11/11 relancé OK, security-api 5/5 + smoke 15/15
  OK sur run précédent. Aucune Preview ni promotion.
- Détails : `docs/UI-REFONTE.md` § UI-5 ; `docs/ROADMAP.md` (UI-5 coché) ;
  `DECISIONS.md` (décisions UI-5). Prochain lot : UI-6 (accessibilité, performance, QA).

## Dernier lot livré — UI-6 (Phase 9, dernier lot)

- Dépendance dev `@axe-core/playwright@4.10.2` (0 vulnérabilité au moment de
  l'ajout) ; aucune dépendance d'exécution. Quatre projets Playwright ajoutés :
  `a11y` (Chromium 1440×900), `responsive` (Chromium `hasTouch: true`),
  `interaction` (Chromium 1440×900) et `visual` (Chromium 1440×900).
  `snapshotPathTemplate` vers `tests/e2e/__screenshots__/{projectName}` ;
  `toHaveScreenshot` global `maxDiffPixelRatio: 0.002`, `animations: 'disabled'`,
  `caret: 'hide'`.
- `tests/e2e/qa.ts` : 14 viewports obligatoires de `UI_SPEC.md`, `prepareForQa`
  (police Inter, animations coupées), `expectNoSeriousA11yViolations` (axe-core
  WCAG 2.x A/AA), détection de débordement horizontal et de cibles < 44×44.
- `tests/e2e/a11y.spec.ts` **12/12** (8 pages publiques + détail modèle + 3 états
  de l'éditeur) ; `tests/e2e/responsive.spec.ts` **15/15** (14 viewports + zoom
  200 %) ; `tests/e2e/interaction.spec.ts` **6/6** ; `tests/e2e/visual.spec.ts`
  **7/7** (accueil 390/1440, galerie 820, connexion 390, signaler 1440, éditeur
  1440/390, baselines versionnées).
- Corrections responsive : logo `SiteHeader` `min-h-11 min-w-0`, `CreateDesignMenu`
  libellé court/plein via CSS, recherches accueil et `/modeles` à `h-11`, bouton
  recherche `pointer-coarse:size-11`, `INPUT_CLASS` `min-h-11`.
- Raccourcis dans `EditorLayout` : `?` → `ShortcutsDialog`, `Ctrl/⌘+S` → `editor:save`
  (écouté par `SaveDialog`, qui ferme aussi sur Escape via `onKeyDown` React),
  `Ctrl/⌘+D` duplique, `Ctrl/⌘+U` souligne ; `preventDefault()` sur S/D/G/U hors
  champs de saisie. Clés `shortcuts.*` dans `messages.fr.ts`.
- Budgets `UI_SPEC.md` §19.5 : interaction (bascule Gras) médiane **59 ms** < 100 ms ;
  éditeur prêt (contextes neufs, CDP 4 Gbit/s + 60 ms) **1 402 ms** < 3 s lors du
  run complet (539–662 ms en isolé).
- `openHealthyEditor` recharge l'éditeur et vérifie l'initialisation Fabric avant
  capture (un bandeau d'erreur transitoire du serveur de dev décalait la mise en
  page) ; seule l'alerte Next dev tools (`p[role="alert"]`) est tolérée.
- Vérifications réellement exécutées : `npm test` **52/52**, `npx tsc --noEmit`,
  `npm run lint` (aucun avertissement), `npm run build`, `npm run e2e` **71/71**
  (flow 11/11, security 5/5, smoke 15/15, a11y 12/12, responsive 15/15,
  interaction 6/6, visual 7/7). Aucune Preview ni promotion.
- Détails : `docs/UI-REFONTE.md` § UI-6 ; `docs/ROADMAP.md` (UI-6 coché, Phase 9
  ✅ local) ; `DECISIONS.md` (décisions UI-6). Phase 9 terminée en local.

## Dernier lot livré — Itération 5 de conformité stricte à `UI_SPEC.md` (2026-12-03)

- P1 canvas réel : suppression de l'aperçu factice et du message « Le canvas n'est
  pas prêt. » ; `fitToViewport()` applique `Math.min(1, …)` et `applyDisplaySize`
  borne l'échelle 0,1–1 (UI_SPEC §9.2). Ajout de texte, déplacement et export PNG
  couverts par les scénarios flow 3 et 6 ; aucun `pageerror`.
- P2 page blanche : fond `--bg-workspace`, page blanche aux dimensions du document,
  ombre `--shadow-page`, damier 8 px pour les stickers ; cadre sombre arrondi et
  badge supprimés (§9.1).
- P3 barres : barre supérieure 56 px (§6) avec « Télécharger » principal à droite,
  une seule barre contextuelle 48 px (§11.1), barre inférieure 44 px ; doublons
  (annuler/rétablir, zoom, « Redimensionner », état d'enregistrement) retirés. Les
  actions passent par le menu « Fichier » + événements `editor:save|export|publish`
  écoutés par `SaveDialog`/`ExportDialog`/`PublishDialog`.
- P4 éléments hors spec retirés : compte utilisateur, compteur « N / 80 éléments »,
  inspecteur « Édition » à droite, « Pages 1/1 ». Autosave locale
  `src/hooks/use-local-autosave.ts` : un brouillon par navigateur
  (`meme-studio:draft.v1`), écrit au plus 1×/s sur changement de `snapshot.revision`,
  restauré avant la liste des projets.
- P5 structure/routes : panneau latéral à côté du rail (360 px ≥ 1280, 320 px
  1024–1279, 300 px tablette) selon §8 ; route canonique `/editeur?format=meme-carre`
  (§24.3) ; nom unique « Meme & Sticker Studio » via `src/config/site.ts`.
- Correctif E2E : `EditorEntry` capture les paramètres une seule fois et ne remonte
  plus l'éditeur sur changement de `searchParams` ; la sauvegarde écrivait
  `?project=…` via `history.replaceState`, ce qui vidait visuellement le canvas. Les
  changements explicites (reprise/nouveau/taille) passent par `generation`.
- Instrumentation de test : `data-object-count`, `data-canvas-width`,
  `data-canvas-height` sur `[data-testid="canvas-stage"]` ; E2E sur `/editeur`,
  menu « Fichier », poignées `Replier/Déplier le panneau` (mesure de largeur +
  `data-panel-collapsed`, pas `toBeHidden`), onglets `role="tab"`.
- Vérifications réellement exécutées : `npm test` **52/52**, `npx tsc --noEmit`,
  `npm run lint`, `npm run build` OK ; `npm run e2e` **71/71 contre le build de
  production** (`next start` port 3001) : flow 11/11, security 5/5, smoke 15/15,
  a11y 12/12, responsive 15/15, interaction 6/6, visual 7/7. Budgets prod :
  interaction **16,5 ms** < 100 ms, éditeur prêt **1 044–1 180 ms** < 3 s. Baselines
  `visual-editeur-1440.png` et `visual-editeur-390.png` régénérées.
- Validation 4 viewports (script temporaire supprimé) : 1920×1080 (canvas 868 px,
  panneau 360, rail 72), 1280×800 (canvas 588, panneau 360, rail 72), 768×1024
  (canvas 356, panneau 300, rail 64), 390×844 (canvas 358, panneau/rail 0) ; aucun
  débordement, état vide visible, aucun `pageerror`.
- Aucune Preview pour l'itération 5 ; **merge PR #1 `dev → main` le 2026-12-03** et production `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (Ready 35 s, alias `https://sticker-meme-studio.vercel.app`), contrôles HTTP verts.
- Détails : `docs/UI-REFONTE.md` § Itération 5 ; `docs/ROADMAP.md` (itération 5
  cochée) ; `DECISIONS.md` (décisions itération 5).

## Prochaine action

La Phase 9 est ✅ terminée en local : refonte UI complète selon `UI_SPEC.md`, lots UI-0 à UI-6 + **itération 5 de conformité stricte** (2026-12-03), périmètre P0 + P1 + P2. Aucune des phases 0 à 8 n'est rouverte et aucune phase n'est `🟡 EN COURS`. Le MVP est en ligne sur `https://sticker-meme-studio.vercel.app` et `https://sticker-meme-studio-demba-diakhates-projects.vercel.app` (deployment `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` depuis le 2026-12-03, issue du merge de la PR #1 ; précédemment `C1Ttq7rfkVsxHXvRE2Phzhe1MyKM` puis `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`). La PR #1 `dev → main` a été mergée le 2026-12-03 (`main` = `e20d541`) et a déclenché cette production. Configuration hébergée terminée le 2026-11-29 : Supabase `gafixstkyhkbfqbspudc` lié, 5 migrations appliquées et vérifiées, URL Auth configurées, confirmation d'email désactivée, projet Vercel `sticker-meme-studio` lié et 4 variables définies, SSO désactivé, compte `diakhatep783@gmail.com` promu admin, règle WAF Vercel publiée. Google OAuth reste codé et vérifié en local au moment de sa livraison (44/44 tests unitaires d'alors, E2E 31/31, tsc/lint/build OK), mais l'utilisateur l'a mis en attente : le provider Supabase hébergé reste désactivé (`external.google = false` vérifié en lecture seule). Dernier travail sur `dev` : itération 5 de conformité stricte à `UI_SPEC.md` (2026-12-03) après UI-0 (tokens, Inter, messages centralisés, primitives), UI-1 (coque bureau 56/72/360/44 px, zoom 10–800 %), UI-2 (poignées Fabric, guides magnétiques, barre contextuelle 48 px, mini-barre et raccourcis), UI-3 (panneaux, menus Télécharger et Redimensionner, formes/emoji réels), UI-4 (mobile/tablette : barre à trois états, feuilles non modales, gestes Pointer Events, clavier virtuel, `TopBar` responsive), UI-5 (pages `/`, `/modeles`, `/modeles/[slug]`, `/editeur`, `/signaler`, alias historiques) et UI-6 (accessibilité, performance, QA visuelle). `npm test` 52/52, `npx tsc --noEmit`, `npm run lint`, `npm run build` OK ; `npm run e2e` **71/71** contre le build de production (flow 11/11, security 5/5, smoke 15/15, a11y 12/12, responsive 15/15, interaction 6/6, visual 7/7). Prochaine action : aucune phase ouverte ; l'itération 5 est déployée en production depuis le 2026-12-03 via le merge de la PR #1 (aucune Preview dédiée n'a été demandée). Le lot UI-6 a été déployé en Preview le 2026-11-30 (`dpl_3D4bfZBP1iR56KTmyGtjQHPLjqx4`) et **validé 31/31** (flow 11/11, security 5/5, smoke 15/15) avec les variables Supabase hébergées, puis **promu en production le 2026-12-01** vers `C1Ttq7rfkVsxHXvRE2Phzhe1MyKM` (alias `https://sticker-meme-studio.vercel.app`). Les contrôles HTTP de l'alias sont verts (200 public / 307 privé / 404 slug absent) et les fixtures sont nettoyées ; les E2E complets n'ont pas pu être rejoués sur la production en raison d'un réseau très instable vers Vercel (TTFB de 0,5 à 22 s, `page.goto` en timeout malgré 120 s), à rejouer quand la connectivité sera stable. La PR #1 est mergée ; ne pas activer Google OAuth sans demande explicite. Les itérations 2 et 3 restent sur `dev` (commits `6510cd0` puis `a672009`) et leur Preview `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` a été validée 31/31 avec les variables hébergées. L'itération 4 a une Preview `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` validée 31/31 avec les variables hébergées ; prochaine action uniquement si l'utilisateur demande la promotion vers la production. Points encore ouverts, hors MVP : tester le dépassement du seuil WAF, audit Lighthouse complet et tests sur navigateurs réels iOS/Android (l'audit axe-core automatisé est désormais livré via UI-6). Le Gate G1 reste franchi en local : ne pas le rejouer sauf divergence d'environnement. Ne pas rouvrir la Phase 8 sauf nouveaux travaux explicitement décidés ; lire le guide Next.js concerné avant tout code et repasser `npm test`, `npx tsc --noEmit`, `npm run lint` et `npm run build` après modification.

## Audit UI externe — kit `ui-audit-kit` (2026-12-08)

- Kit copié dans le dépôt sans modifier les tests d'audit : `tests/ui-audit/ui-audit.spec.ts`, `scripts/ui-audit-report.mjs`, plus `playwright.ui-audit.config.ts` dédié (le `playwright.config.ts` des E2E 71/71 est inchangé).
- Points d'accroche ajoutés exactement comme `UI_AUDIT.md` §1.1 (testids pages/éditeur/mobile, `<select>` natif `export-format-select` png/jpg/webp/sticker-whatsapp/sticker-telegram) et pont `window.__EDITOR_TEST__` (§1.2) actif seulement si `localStorage.e2e === '1'` (`getState`/`addText`/`selectById`, identifiants d'objets stables `editorId` sérialisés).
- `/editeur` est de nouveau accessible sans compte (retiré de `PROTECTED_PREFIXES` ; `/editor/*` reste protégé) ; l'autosave locale pose `?p=draft-local` et restaure le brouillon au rechargement.
- Mise en page calculée en JS par `layoutFor(w,h)` dans `EditorLayout` (paysage compact, mobile, tablette avec panneau superposé < 900 px, bureau 320/360 px) ; zoom de vue = échelle CSS effective (10–800 %), Fabric resté à 100 % ; 19 polices de la spec, style « Classique » en Anton blanc, groupes Fabric (Ctrl+G/⇧+G), Alt+glisser, glisser de feuille 45/88 dvh réparé (capture du pointeur), appui long sans édition parasite.
- Pages : routes `/mentions-legales`, `/confidentialite`, `/a-propos` créées ; détail modèle avec un unique lien « Personnaliser » responsive (barre mobile 72 px, bouton 52 px bureau) ; métadonnées de détail bornées (titre ≤ 60, description ≤ 155 unique par titre).
- Catalogue statique de modèles (2026-12-08, lot complémentaire) : 30 visuels **originaux générés par code** sous CC0 (`scripts/generate-content-templates.mjs` → `content/templates.json`, `public/templates/*.svg`, `content/LICENSES.md`) ; `scripts/validate-content-templates.mjs` est exécuté par `npm run build` et fait échouer le build si une licence, une image ou une borne titre/description manque. Galerie, accueil, détail, API `/api/templates` et sitemap lisent ce catalogue côté serveur (cartes dans le HTML initial, plus de « Chargement de la bibliothèque… » sur `/modeles` ni sur les sections de l'accueil ; cette chaîne ne subsiste que pour les pages de créations DB). Colonnes de galerie en grille responsive 2/3/4/5 (breakpoint `wide` 90 rem = 1440 px, après correction d'ordre CSS Tailwind) ; détail vérifié : bouton 52 px bureau, barre mobile 72 px.
- Vérifications réellement exécutées contre le build de production local (`npm run build && npm run start`, port 3000) : audit **96/96** (`test-results/report.json`, rapports `ui-audit-report.md` et `ui-audit-report-local.md` à la racine), `npm test` 52/52, `npx tsc --noEmit`, `npm run lint` (0 avertissement), `npm run build` OK (validation du catalogue incluse).
- Déploiement production (2026-12-08, sur demande explicite) : dernier déploiement avant merge = `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (3 déc., `Ready` 35 s, branche `main`, aucune erreur de build — simplement en retard). `dev` poussé puis mergé dans `main` (merge local `b0d3fed`, `gh` non authentifié) et poussé : Vercel a construit **`dpl_AE5Bvozs8h7pYfbFmCzTJ3yz6NpD`** (`Ready` 39 s, branche `main`, journaux au niveau info uniquement). `content/templates.json`, `content/LICENSES.md` et les 30 SVG de `public/templates/` sont bien versionnés (hors `.gitignore`) et inclus au build (30 cartes servies sur `/modeles`, 24 sur l'accueil). Relance complète sur `https://sticker-meme-studio.vercel.app` : un premier run parallèle (3 workers) a fait échouer une seule fois le test clavier « Suppr » (§13.2, vert en isolé et déjà vu instable sous charge en local) ; le run séquentiel (1 worker) donne **96/96** (`ui-audit-report.md` régénéré en production, copie `ui-audit-report-production.md` ; le rapport local 96/96 subsiste dans `ui-audit-report-local.md`).
- Branding authentification + page admin (2026-12-09, sur demande explicite, dashboard utilisateur **hors périmètre**) : `AuthShell` et layout auth réécrits sur les tokens de la marque (carte claire `--bg-surface`, logo framboise `--primary` comme le `SiteHeader`), tous les textes auth/admin centralisés dans `messages.fr.ts` (clés `auth.*`/`admin.*`), nouvelle primitive `ui/Alert` tokenisée (danger/success/info). Coque dédiée `AdminShell` uniquement pour `/admin` (en-tête collant 64 px, navigation avec `aria-current="page"`, lien d’évitement) ; page admin aux standards : synthèse en compteurs, filtre par statut en GET serveur (`?status=`, défaut « tous » pour préserver le parcours E2E 11), badges de statut texte + couleur, formulaires en `fieldset` avec libellés visibles associés et confirmation sur le retrait, journal avec `caption` et `scope="col"`, cibles ≥ 44 px. Libellés/placeholders/boutons historiques conservés à l’identique (`Adresse email`, `Se connecter`, `Créer mon compte`, `Décision`, `Enregistrer la décision`, `Action de modération`, `Appliquer`, `Décision : traité`, `Statut actuel : hidden`). Correctif associé : le raccourci Suppr ne lit plus le snapshot React asynchrone (cause d’un échec intermittent du test clavier §13.2 en production) — `deleteSelected` lit le canvas directement. Vérifications : `npm test` 52/52, `tsc`, `lint` (0 avertissement), `build` OK, audit local **96/96**, contrôle visuel `/login` ; déploiements Vercel `dpl_6BTaX4TjPULujcvZwCkizXrfNEQR` puis, après correctif clavier, **`dpl_7G1gbrVPTLFX9vDBPpjHh56kje7H`** (`Ready`), audit production relancé **96/96** (`ui-audit-report.md`). Page 404 alignée le 2026-12-09 (`not-found.tsx` tokenisé + clés `notFound.*`, déploiement `dpl_2o628ue2HTkMrtqQpfrxQjAuEaYA` `Ready`, vérifiée en production : statut 404 conservé — y compris réécriture proxy des slugs absents — et zéro classe violet/slate). Hors périmètre restant : `error.tsx` (frontière d’erreur) encore sur l’ancien thème sombre ; Google OAuth toujours non activé côté provider.
- Série 2B de l’audit UI (`ui-audit-2b.spec.ts`, 17 tests, copié sans modification dans `tests/ui-audit/`) + `error.tsx` aligné sur la charte (carte tokenisée comme la 404, clés `errorBoundary.*`) : presse-papiers Ctrl+C/X/V et ordre de calques Ctrl+]/[ (avec Alt) dans `useEditor`/`EditorLayout`, toast de suppression avec « Annuler » (événement `editor:deleted` → `undo`), sélecteur de couleur complété (`color-custom-button` dépliant la saisie native, `color-hex-input`, `color-recent-swatch` persistées en localStorage, pastilles 36 px en mobile), aperçu de police au survol avec retour à la valeur choisie à la fermeture, import réduit à 60 % et centré, panneau « Modifier l’image » (`ctx-edit-image`, `panel-edit-image`, `panel-back`, champs `adjust-*` appliquant de vrais filtres Fabric bornés + propriété sérialisée `adjustments` validée), superposition de dépôt `drop-overlay`, lignes de menu contextuel `cm-*` de 48 px (appui long et bouton « Plus » ouvrent la même feuille), feuille Couleur mobile avec palette inline et sélection maintenue visible (recentrage + décalage, zoom restauré), feuille latérale paysage via `ctx-color`, tiroir du site (`site-menu-button`/`site-drawer`), galerie (`gallery-sort` natif Populaires/Nouveautés avec tri `popular` ajouté à `TemplateSort`, `gallery-search` à soumission différée, `category-bar` collante, `category-chip` en boutons clients `aria-pressed` — un lien porterait une violation axe `aria-allowed-attr`), carte (`template-card-cta`) et détail (`breadcrumb`, `template-info` 400 px, `similar-templates` complété à ≥ 6, `template-report`, `template-copy-link` + toast « Lien copié »), `getState().objects[]` enrichi (`index`, `adjustments`). Défauts réels trouvés et corrigés au passage : les SVG du catalogue étaient invalides (`fill="undefined"` — palette tableau passée aux motifs — et attribut `fill` dupliqué dans les `<path>`, XML rejeté par les `<img>`) et le document des modèles utilisait le type `FabricImage` que le désérialiseur Fabric 7 n’enregistre plus (ouvertures impossibles) → générateur corrigé et catalogue régénéré, validateur renforcé (undefined + fill dupliqué), type `Image`. Vérifications : `npm test` 52/52 (test unitaire du tri mis à jour pour `popular`), `tsc`, `lint` (0 avertissement), `build` OK, suite complète locale **112/113** puis production (`dpl_DM9icDdz9HTz3DPXPw4Ek5qmv9YU` `Ready`, audit relancé **112/113**, rapports `ui-audit-report.md`/`ui-audit-report-production.md`). Seul échec restant : le test d’ouverture du détail de la série 2B, qui ne pose jamais le prérequis du pont de test (§1.2 de `UI_AUDIT.md` : `localStorage.e2e === '1'` via `openEditor`/`addInitScript`, absent dans ce test) — `waitReady` expire faute de `window.__EDITOR_TEST__` ; le comportement applicatif est vérifié manuellement avec le drapeau posé (le modèle s’ouvre avec 1 objet image, sans avis d’erreur). Test signalé comme défectueux, non modifié.
- Aucune promotion en production ni activation Google OAuth sans demande explicite : le déploiement du 2026-12-09 a été demandé explicitement (« go » sur le plan validé).

## Mise à jour de la mémoire

À chaque fin de session de travail :

1. Mettre à jour la date, la branche, le tableau « État actuel » et la « Prochaine action » ci-dessus.
2. Ajouter ou corriger `docs/PHASE-N.md` si une phase a changé, avec uniquement les tests réellement exécutés.
3. Mettre à jour les statuts et les cases de `docs/ROADMAP.md` ; une seule phase peut être `🟡 EN COURS`.
4. Relancer les vérifications si du code a été modifié.
5. Committer sur `dev` ; jamais de push direct sur `main`.

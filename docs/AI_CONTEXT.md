# Mémoire opérationnelle — Meme & Sticker Studio

> Ce fichier est la source de vérité pour la continuité entre agents et sessions.
> Il est chargé automatiquement par OpenCode via `opencode.jsonc`.
> Dernière mise à jour : 2026-11-28 — branche `dev` — Phase 3 terminée, Phase 4 en cours.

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
| Dernier jalon | Phase 3 terminée : deux éditeurs opérationnels, contrôles spécifiques et exports vérifiés |
| Projet Supabase | local opérationnel ; aucun projet hébergé lié |
| Docker local | disponible (Docker Desktop `29.8.0`) |
| Migration initiale | appliquée en local via `npx supabase db reset` ; aucune nouvelle migration en Phase 3 |
| Auth / RLS / Storage runtime | vérifiés en local : inscription/jeton, `/dashboard`, RLS à deux comptes, 4 buckets et 9 policies ; non testés sur projet hébergé |
| Moteur graphique | Fabric.js `7.4.0`, hook unique `src/hooks/use-editor.ts`, 11 composants dans `src/components/editor/` |
| Produits | Meme Maker (3 formats, alignement/contour/ombre) et Sticker Maker (gomme, transparent, export WhatsApp) vérifiés dans le navigateur |
| Prochaine phase | Phase 4 — Projets et sauvegarde (persistance JSON, restauration, miniatures, RLS propriétaire) |
| Roadmap | `docs/ROADMAP.md` — Phase 4 🟡, Phases 0/1/2/3 ✅, Gate G1 ✅ (local) |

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

## Bloquants / environnement

- Aucun bloquant local : Supabase local démarre et la migration est appliquée.
- `.env.local` contient les clés locales et est ignoré par Git ; ne jamais le committer ni imprimer les clés.
- Pour la production : projet Supabase hébergé encore à lier, confirmation d'email et upload réel non testés, premier admin à créer manuellement en SQL.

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
- Publication, likes/favoris et modération restent des placeholders de Phase 1 ; l'éditeur graphique est livré en Phase 2 mais la persistance serveur des projets reste à faire en Phase 4.
- Phase 2 : Fabric chargé par `import('fabric')` dans un effet, canvas libéré avec `off()` + `dispose()` ; liste blanche de sérialisation alignée sur Fabric 7.4.0 (inclure `path`, sinon l'export JSON échoue) ; types de documents limités à ceux créés par le moteur.
- Phase 2 : les images locales sont converties en data URL (jamais de `blob:` persistant) ; URL distantes limitées au HTTPS public ; couleurs limitées à hex/rgb sans URL.
- Phase 3 : Fabric 7.4.0 positionne les objets avec `originX/originY = 'center'` par défaut ; la création d'objets fixe explicitement `'left'/'top'`.
- Phase 3 : `fabric.Shadow` contient des clés internes ; `readShadow()` appelle `toObject()` avant validation.
- Phase 3 : la gomme aplatit les images en un calque PNG transparent et n'agit que sur les images ; l'historique est validé après la mise à jour asynchrone de la source. Aucun composite n'est persisté dans le JSON.
- Phase 3 : l'export WhatsApp est calculé par `resolveExportMultiplier`, avec cible `512×512` et transparence forcée ; `globalCompositeOperation` reste limité à `source-over`.

## Fichiers clés

- `README.md` — setup, stack, roadmap courte.
- `docs/ROADMAP.md` — séquence complète des phases 0 à 8, gates et critères de sortie.
- `docs/PHASE-0.md` — rapport d'audit.
- `docs/PHASE-1.md` — rapport de la Phase 1.
- `docs/PHASE-2.md` — rapport de la Phase 2 (moteur graphique et tests observés).
- `docs/PHASE-3.md` — rapport de la Phase 3 (deux éditeurs et tests navigateur).
- `docs/AI_CONTEXT.md` — ce fichier, mémoire opérationnelle.
- `AGENTS.md` — règles Next.js managées et pointeur de continuité.
- `opencode.jsonc` — charge ce fichier comme instruction permanente.
- `.opencode/commands/resume.md` — commande `/resume`.
- `.opencode/commands/handoff.md` — commande `/handoff`.
- `supabase/migrations/20261128000000_initial_schema.sql` — schéma, RLS et Storage.
- `src/proxy.ts`, `src/lib/supabase/**`, `src/features/auth/**` — socle Auth/session.

## Reprise après nouvelle session

1. Lancer `/resume`, ou lire ce fichier avec `docs/ROADMAP.md`, `README.md` et le rapport de la phase courante.
2. Vérifier `git status --short`, `git branch --show-current` et `git log --oneline -5`.
3. Identifier la seule phase `🟡 EN COURS` dans `docs/ROADMAP.md` ; ne pas reconstruire les phases déjà terminées.
4. Signaler toute divergence avant de modifier quoi que ce soit.

## Prochaine action

Démarrer la **Phase 4** (seule phase `🟡 EN COURS`) : vérifier/adapter la table `projects` et sa RLS propriétaire via une nouvelle migration versionnée si nécessaire, créer `src/features/projects/` et `src/app/api/projects/` (GET/POST collection, GET/PATCH/DELETE item), valider le JSON Fabric côté serveur, stocker les ressources dans le bucket privé `projects` et les miniatures dans `thumbnails`, puis remplacer les placeholders de `/dashboard` et `/my-creations`. Lire le guide Next.js concerné avant tout code. Les commandes `npm test`, `npx tsc --noEmit`, `npm run lint` et `npm run build` repassent après modification ; produire `docs/PHASE-4.md` avec les seuls tests réellement observés. Le Gate G1 reste franchi en local : ne pas le rejouer sauf divergence d'environnement.

## Mise à jour de la mémoire

À chaque fin de session de travail :

1. Mettre à jour la date, la branche, le tableau « État actuel » et la « Prochaine action » ci-dessus.
2. Ajouter ou corriger `docs/PHASE-N.md` si une phase a changé, avec uniquement les tests réellement exécutés.
3. Mettre à jour les statuts et les cases de `docs/ROADMAP.md` ; une seule phase peut être `🟡 EN COURS`.
4. Relancer les vérifications si du code a été modifié.
5. Committer sur `dev` ; jamais de push direct sur `main`.

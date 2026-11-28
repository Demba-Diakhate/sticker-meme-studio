# Phase 5 — Bibliothèque ✅

> Rapport de phase — branche `dev` — 2026-11-28.
> Seuls les tests réellement exécutés sont reportés ci-dessous.

## Objectif

 Offrir une découverte publique des catégories réelles, des modèles actifs et des créations publiées, avec recherche, filtres, tri, pagination et pages de détail, sans publier ni inventer de contenu avant la Phase 6.

## Fonctionnalités livrées

- `GET /api/categories` : catégories actives, filtrables par `type` (`meme`, `sticker`, `both`).
- `GET /api/templates` : modèles `active` dont la catégorie est elle-même active ; filtres `type` et `category`.
- `GET /api/creations` : créations `published` avec `type`, `category`, `q`, `sort`, `page` et `pageSize`. Défauts : `all`, aucune catégorie, aucune recherche, `recent`, page `1`, `12` éléments ; maximum `24` par page.
- Recherche insensible à la casse sur le titre et la description, avec assainissement des entrées et neutralisation des jokers `%` et `_` de `ilike`.
- Validation stricte des paramètres : type, tri, slug de catégorie, recherche, page et taille de page invalides renvoient `400`.
- Pages publiques `/explore`, `/memes` et `/stickers` alimentées par les données réelles ; `/memes` et `/stickers` forcent leur type. Formulaires GET pour filtrer, réinitialisation et pagination.
- Pages de détail `/meme/[slug]` et `/sticker/[slug]` : métadonnées dynamiques, vérification du type et statut `404` réel pour un slug absent, invalide ou du mauvais type.
- États vides explicites : aucun modèle actif et aucune création publiée ne sont simulés. Aucun lien de publication, téléchargement, partage, like ou favori n'a été ajouté.

## Schéma et migration

- Aucune migration ajoutée.
- Vérification de `supabase/migrations/20261128000000_initial_schema.sql` :
  - `categories_read_active` autorise la lecture publique des seules catégories actives (ou admin).
  - `templates_read_active` exige `status = 'active'` **et** une catégorie active.
  - `creations_read` autorise la lecture publique des créations `published` (ou admin).
- Les six catégories réelles sont déjà seedées par la migration initiale ; aucun modèle fictif n'est inséré.

## Fichiers créés

- `src/features/library/validation.ts`
- `src/features/library/validation.test.ts`
- `src/features/library/types.ts`
- `src/features/library/service.ts`
- `src/features/library/http.ts`
- `src/features/library/detail.ts`
- `src/app/api/creations/route.ts`
- `src/app/api/categories/route.ts`
- `src/app/api/templates/route.ts`
- `src/components/library/LibraryHeader.tsx`
- `src/components/library/LibraryFilters.tsx`
- `src/components/library/CreationCard.tsx`
- `src/components/library/TemplateCard.tsx`
- `src/components/library/EmptyState.tsx`
- `src/components/library/Pagination.tsx`
- `src/components/library/LibraryBrowser.tsx`
- `src/components/library/CreationDetail.tsx`
- `src/app/(public)/meme/[slug]/page.tsx`
- `src/app/(public)/sticker/[slug]/page.tsx`
- `docs/PHASE-5.md`

## Fichiers modifiés

- `package.json` : le script `test` exécute aussi `src/features/library/validation.test.ts`.
- `src/app/(public)/memes/page.tsx`, `src/app/(public)/stickers/page.tsx`, `src/app/(public)/explore/page.tsx` : remplacement des placeholders par la bibliothèque réelle dans une frontière `<Suspense>`.

## Décisions techniques

- Les lectures Supabase passent par `createClient()` et `await io()` dans `src/features/library/service.ts`, afin de rester compatibles avec Cache Components.
- Les Route Handlers ne déclarent pas `dynamic = 'force-dynamic'` ; la lecture de `request.nextUrl.searchParams` suffit à les rendre dynamiques.
- `listTemplates()` applique explicitement `status = 'active'` et le contrôle de catégorie active, en plus de la RLS.
- `listCreations()` utilise un `count: 'exact'` et un `range()` serveur ; la pagination n'est jamais calculée côté navigateur.
- `loadDetailCreation()` est mémoïsé par requête avec `cache()` de React pour partager la lecture entre `generateMetadata()` et la page.
- Les pages de détail utilisent `await connection()` avant toute vérification et `export const instant = false` : le statut `404` doit être décidé avant le début du flux. Un `notFound()` placé uniquement dans un composant streamé renvoyait un corps 404 avec un statut HTTP `200`.
- La phase 7 devra prévoir l'UI d'administration des modèles ; la Phase 5 ne crée aucun écran admin.

## Tests exécutés et résultats observés

### Automatiques

- `npm test` : **28/28 réussis**, dont 5 nouveaux tests de validation de la bibliothèque. Aucun échec.
- `npx tsc --noEmit` : réussi, sans erreur.
- `npm run lint` : réussi, sans erreur ni avertissement.
- `npm run build` : réussi. Les routes `/api/categories`, `/api/creations`, `/api/templates`, `/memes`, `/stickers`, `/explore`, `/meme/[slug]` et `/sticker/[slug]` apparaissent dans le résultat de build.

Un premier build avait échoué sur `/sticker/[slug]` : `connection()` était appelé hors de `<Suspense>`, ce qui empêchait le prerender. L'ajout de `export const instant = false` sur les deux pages de détail a résolu le problème ; le build a ensuite été relancé avec succès.

### HTTP sur Supabase local et serveur Next local

État sans aucune donnée publiée :

- `GET /api/categories` → `200` : six catégories réelles, aucune catégorie inactive.
- `GET /api/templates` → `200` : tableau vide ; `GET /api/creations` → `200` : tableau vide et pagination `total: 0`.
- `GET /api/creations?type=admin` → `400` avec `{"error":"Type invalide."}`.
- `/explore` contient bien « Aucun modèle actif pour le moment » et « Aucune création pour ces filtres ».
- `/meme/does-not-exist`, `/sticker/does-not-exist` et `/meme/bad_slug` → **404**.

Intégration avec fixtures locales temporaires (compte de test, 14 créations dont 13 `published` et 1 `hidden`, 4 modèles dont 2 actifs visibles et 1 catégorie inactive) :

1. Liste publique : `13` créations publiées, `12` éléments en page 1, `totalPages: 2`, `hasMore: true`, création `hidden` absente.
2. Page 2 : `1` élément, `hasMore: false`, création la plus ancienne en premier pour le tri `recent`.
3. Filtre `type=meme` → `9` résultats ; `type=sticker` → `4` résultats, tous du bon type.
4. Filtre `category=humour` → `5`, `category=reactions` → `4`, `category=stickers-texte` → `4`.
5. Recherche `q=chat` → `3` résultats, tous avec « chat » dans le titre, insensible à la casse.
6. Tri `sort=popular` → premier résultat `Merci collant` avec `60` likes ; la création masquée `999` likes reste exclue.
7. `type=admin`, `category=../secret`, `q=foo(bar)`, `sort=random`, `page=0` et `pageSize=25` → **400** dans tous les cas.
8. `/api/categories` : aucune catégorie inactive ; les six catégories réelles restent seules.
9. `/api/templates` : exactement les deux modèles actifs attendus ; le brouillon et le modèle de catégorie inactive sont absents. `?type=sticker` → `1` modèle ; `?category=humour` → `1` modèle.
10. `/explore?category=stickers-texte&type=sticker` contient `Merci collant` et non la création masquée ; `?type=admin` affiche l'avertissement « Filtres invalides : les valeurs par défaut ont été appliquées. ».
11. `/memes` contient un meme et aucun sticker ; `/stickers` contient un sticker et aucun meme. `/meme/<slug publié>` → `200` ; la création masquée et le mauvais type de slug → `404`.

Les fixtures ont ensuite été supprimées. Une vérification supplémentaire a confirmé : **0** création, **0** modèle, **0** catégorie et **0** compte de test résiduels avec le préfixe `phase5-`. Les API publiques sont revenues à un état vide (`total: 0`, `templates: []`).

### Non exécuté

- Aucune vérification sur un projet Supabase hébergé : seul le projet local est lié.
- Aucun scénario Playwright/navigateur dans cette phase ; les pages ont été vérifiées par réponses HTTP et contenu rendu, pas par interaction UI automatisée.
- Aucune publication réelle : le cycle création → partage reste l'objet de la Phase 6.

## Problèmes et limites

- Le statut `404` des pages de détail a nécessité un rendu bloquant volontaire (`instant = false`) plutôt qu'un composant streamé, afin d'obtenir un vrai code HTTP pour les moteurs de recherche.
- Le bucket `thumbnails` reste privé depuis la Phase 4. La Phase 6 devra choisir explicitement la stratégie des miniatures publiques pour les créations.
- L'administration des modèles n'est pas livrée ici, conformément au séquencement ; les modèles restent donc volontairement absents de l'application.

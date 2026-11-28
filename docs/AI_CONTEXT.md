# Mémoire opérationnelle — Meme & Sticker Studio

> Ce fichier est la source de vérité pour la continuité entre agents et sessions.
> Il est chargé automatiquement par OpenCode via `opencode.jsonc`.
> Dernière mise à jour : 2026-11-28 — branche `dev` — Phase 1 et Gate G1 validés en local.

## Règles non négociables

- Spécification source : `C:\Users\DELL\Downloads\MEME & STICKER STUDIO.md` (hors dépôt). Si elle est indisponible, s'en tenir à `README.md` et aux rapports de phase.
- Ne jamais inventer de données, de tests réussis ou d'état « terminé ».
- Ne jamais exposer `SUPABASE_SERVICE_ROLE_KEY` au frontend ni contourner RLS.
- Ne jamais pusher directement sur `main`. Travailler sur `dev`, committer avant de terminer une session.
- Avant d'écrire du code Next.js, lire le guide concerné dans `node_modules/next/dist/docs/`.
- Après changement de code : `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- Maintenir ce fichier à jour avec la commande `/handoff`.
- La roadmap exhaustive est `docs/ROADMAP.md` : ne travailler que sur la phase marquée `🟡 EN COURS` et ne jamais franchir un gate non validé.
- Le rapport d'audit est `docs/PHASE-0.md` ; les rapports de phase suivants sont `docs/PHASE-N.md`.

## État actuel

| Élément | État |
| --- | --- |
| Branche | `dev` |
| Dernier jalon | Phase 1 et Gate G1 validés sur Supabase local |
| Projet Supabase | local opérationnel ; aucun projet hébergé lié |
| Docker local | disponible (Docker Desktop `29.8.0`) |
| Migration initiale | appliquée en local via `npx supabase db reset` |
| Auth / RLS / Storage runtime | vérifiés en local : inscription/jeton, `/dashboard`, RLS à deux comptes, 4 buckets et 9 policies ; non testés sur projet hébergé |
| Prochaine phase | Phase 2 — moteur graphique Fabric.js |
| Roadmap | `docs/ROADMAP.md` — Phase 2 🟡, Gate G1 ✅ (local) |

## Phase 1 — déjà réalisé

- Next.js 16, React 19, Tailwind CSS 4, `@supabase/ssr`, Zod installés.
- Clients Supabase navigateur, serveur et proxy ; rafraîchissement via `getClaims()` ; point d'entrée `src/proxy.ts`.
- Auth SSR : login, register, forgot-password, update-password, confirm et sign-out.
- Migration `supabase/migrations/20261128000000_initial_schema.sql` : tables, index, triggers de compteurs, RLS, buckets Storage et catégories réelles.
- Routes publiques, protégées et admin avec placeholders explicites pour les fonctionnalités non livrées.
- Gate G1 franchi en local : migration appliquée, Auth vérifiée, RLS testée avec deux comptes réels (8/8), garde admin confirmée en `307` pour un `user` et en `200` pour un admin, aucun `service_role` dans les 22 fichiers du bundle client.
- `npx tsc --noEmit`, `npm run lint` et `npm run build` exécutés avec succès après les corrections.
- Rapport détaillé : `docs/PHASE-1.md`.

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
- Éditeur, publication, likes/favoris et modération restent des placeholders de Phase 1, pas des fonctionnalités terminées.

## Fichiers clés

- `README.md` — setup, stack, roadmap courte.
- `docs/ROADMAP.md` — séquence complète des phases 0 à 8, gates et critères de sortie.
- `docs/PHASE-0.md` — rapport d'audit.
- `docs/PHASE-1.md` — rapport de la Phase 1.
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

Démarrer la **Phase 2** (seule phase `🟡 EN COURS`) : installer Fabric.js en documentant la version exacte, lire le guide Next.js concerné avant tout code, puis créer `src/hooks/use-editor.ts` et les composants de `src/components/editor/` sans dupliquer la logique Fabric. Le Gate G1 est déjà franchi en local : ne pas le rejouer sauf divergence d'environnement.

## Mise à jour de la mémoire

À chaque fin de session de travail :

1. Mettre à jour la date, la branche, le tableau « État actuel » et la « Prochaine action » ci-dessus.
2. Ajouter ou corriger `docs/PHASE-N.md` si une phase a changé, avec uniquement les tests réellement exécutés.
3. Mettre à jour les statuts et les cases de `docs/ROADMAP.md` ; une seule phase peut être `🟡 EN COURS`.
4. Relancer les vérifications si du code a été modifié.
5. Committer sur `dev` ; jamais de push direct sur `main`.

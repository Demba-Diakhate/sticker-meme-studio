# Mémoire opérationnelle — Meme & Sticker Studio

> Ce fichier est la source de vérité pour la continuité entre agents et sessions.
> Il est chargé automatiquement par OpenCode via `opencode.jsonc`.
> Dernière mise à jour : 2026-11-28 — branche `dev`.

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
| Dernier jalon | Phase 1 commitée ; dispositif de continuité agent ajouté |
| Projet Supabase | non lié |
| Docker local | indisponible |
| Migration initiale | écrite, non appliquée |
| Auth / RLS / Storage runtime | non testés |
| Prochaine phase (après Gate G1) | Phase 2 — moteur graphique Fabric.js |
| Roadmap | `docs/ROADMAP.md` — Phase 1 🟡, Gate G1 ⛔ |

## Phase 1 — déjà réalisé

- Next.js 16, React 19, Tailwind CSS 4, `@supabase/ssr`, Zod installés.
- Clients Supabase navigateur, serveur et proxy ; rafraîchissement via `getClaims()` ; point d'entrée `src/proxy.ts`.
- Auth SSR : login, register, forgot-password, update-password, confirm et sign-out.
- Migration `supabase/migrations/20261128000000_initial_schema.sql` : tables, index, triggers de compteurs, RLS, buckets Storage et catégories réelles.
- Routes publiques, protégées et admin avec placeholders explicites pour les fonctionnalités non livrées.
- `npx tsc --noEmit`, `npm run lint` et `npm run build` exécutés avec succès.
- Rapport détaillé : `docs/PHASE-1.md`.

## Bloquants / environnement

- Aucun projet Supabase lié (`npx supabase link` non effectué).
- Pas de Docker local, donc `npx supabase start` indisponible.
- Par conséquent : migration non appliquée, policies RLS non exécutées, flux Auth et Storage non testés à l'exécution, aucune donnée insérée.

## Décisions techniques

- Next.js 16 : `src/proxy.ts` remplace `middleware.ts`.
- `cacheComponents: true` impose `<Suspense>` autour de `cookies()`, `searchParams`, `params` et des lectures de session.
- Session dans le proxy via `getClaims()` uniquement, jamais `getSession()`.
- Rôle admin : source de vérité `public.profiles.role` via `public.is_admin()` en `SECURITY DEFINER` ; l'inscription force `'user'`.
- Formulaires : `useActionState` + Zod ; React Hook Form non installé.
- Catégories seedées comme taxonomie réelle ; templates non seedés, réservés à l'administration.
- Pied de page sans `new Date()` afin de rester compatible avec le prerender Cache Components.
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

Franchir le **Gate G1** de `docs/ROADMAP.md` : lier un projet Supabase ou démarrer un Supabase local, appliquer `20261128000000_initial_schema.sql`, puis vérifier manuellement inscription/connexion, RLS et accès Storage. La Phase 2 (moteur graphique Fabric.js) ne démarre qu'après ce gate.

## Mise à jour de la mémoire

À chaque fin de session de travail :

1. Mettre à jour la date, la branche, le tableau « État actuel » et la « Prochaine action » ci-dessus.
2. Ajouter ou corriger `docs/PHASE-N.md` si une phase a changé, avec uniquement les tests réellement exécutés.
3. Mettre à jour les statuts et les cases de `docs/ROADMAP.md` ; une seule phase peut être `🟡 EN COURS`.
4. Relancer les vérifications si du code a été modifié.
5. Committer sur `dev` ; jamais de push direct sur `main`.

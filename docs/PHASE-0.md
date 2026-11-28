# Rapport — Phase 0 : Audit du projet

Date : 2026-11-28  
Branche de travail retenue : `dev`

## Périmètre de l'audit

Examen du dossier de travail avant toute modification : structure, framework, versions, dépendances, routes, composants, configuration, authentification, migrations Supabase et fonctionnalités existantes.

## État détecté

| Élément | Observation |
| --- | --- |
| Dépôt | Dossier vide au départ, sans historique Git |
| Framework | Aucun |
| TypeScript | Aucune configuration |
| Routes / composants | Aucun |
| Authentification | Aucune |
| Base de données | Aucune migration ni schéma |
| Supabase CLI | Non initialisé |
| Dépendances | Aucune |
| Fonctionnalités existantes | Aucune |

Aucune technologie existante n'a donc été remplacée et aucune fonctionnalité opérationnelle n'a été supprimée.

## Conflits identifiés avec le cahier des charges

- Le cahier des charges propose `middleware.ts` pour Supabase SSR ; la version installée de Next.js (16) utilise `src/proxy.ts`. Résolution : conserver Next.js 16 et utiliser `proxy.ts`.
- Le cahier des charges mentionne React Hook Form « si nécessaire » ; les actions serveur avec `useActionState` et Zod suffisent pour le MVP. Résolution : ne pas installer React Hook Form.
- Le cahier des charges prévoit une clé `NEXT_PUBLIC_SUPABASE_ANON_KEY` ; la CLI Supabase récente emploie aussi `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Résolution : accepter les deux dans `.env.example`, sans exposer `SUPABASE_SERVICE_ROLE_KEY`.
- Le cahier des charges prévoit `cacheComponents` implicite dans le scaffold Next.js ; les lectures de cookies, `searchParams` et `params` doivent être enveloppées dans `<Suspense>`. Résolution : appliquer cette contrainte dès la Phase 1.
- Fabric.js et Sharp ne sont pas nécessaires avant les phases 2 et 6. Résolution : différer leur installation pour éviter des dépendances inutiles dans les fondations.

## Stack retenue et validée

- Next.js 16.4.6 (App Router, Server Components, Server Actions, Cache Components).
- React 19.3.0.
- TypeScript.
- Tailwind CSS 4.3.3.
- `@supabase/ssr` 0.12.7.
- Zod 4.6.7.
- Supabase Auth, PostgreSQL, Storage et RLS.
- Cible : Vercel + Supabase.
- Fabric.js : Phase 2.
- Sharp : Phase 6.

## Architecture proposée

Conserver une organisation par responsabilités :

```text
src/app/        routes publiques, auth, protégées, admin, api
src/components/ ui, layout, auth, puis editor/library/creation/sharing/admin
src/features/   logique métier par domaine
src/lib/        supabase, validations, permissions, storage, image, utils
src/hooks/      use-editor.ts en Phase 2
src/types/      types partagés et database
supabase/       config + migrations versionnées
docs/           rapports de phase, contexte agent, roadmap
```

## Plan d'exécution présenté

1. Phase 0 — audit et plan (ce document).
2. Phase 1 — fondations : auth SSR, migrations, RLS, Storage, routes protégées.
3. Gate G1 — validation réelle de Supabase, RLS et Auth avant toute autre phase.
4. Phase 2 — moteur graphique Fabric.js.
5. Phase 3 — Meme Maker et Sticker Maker.
6. Phase 4 — projets et sauvegarde.
7. Phase 5 — bibliothèque publique.
8. Phase 6 — publication, partage et téléchargement.
9. Phase 7 — likes, favoris, signalements et administration.
10. Phase 8 — tests, optimisation et préparation au déploiement.

Le détail exécutif est dans `docs/ROADMAP.md`.

## Validation utilisateur

Le plan a été présenté avec deux options. L'utilisateur a répondu :

> « Valider — Phase 1 (recommandé) »

 puis, pour Supabase :

> « Migrations seules pour l'instant (recommandé) »

En conséquence, la Phase 1 a été implémentée au niveau code et les migrations ont été écrites, mais aucune base distante ni locale n'a été modifiée.

## Résultat

- ✅ Audit terminé.
- ✅ Plan adapté et validé.
- ✅ Aucune décision architecturale imposée sans justification.
- ⛔ Validation Runtime Supabase reportée au Gate G1, faute de projet lié et de Docker local.

## Fichiers issus de l'audit

- `docs/PHASE-0.md` — ce rapport.
- `docs/ROADMAP.md` — séquence complète des phases et gates.
- `docs/AI_CONTEXT.md` — mémoire opérationnelle pour la continuité entre agents.

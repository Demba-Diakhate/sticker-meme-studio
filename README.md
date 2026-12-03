# Meme & Sticker Studio

Application web de création de memes et de stickers : éditeur canvas, projets
sauvegardés, publication instantanée, bibliothèque publique, partage et modération.

## Stack

- Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript
- Tailwind CSS 4
- Supabase (Auth SSR, PostgreSQL + RLS, Storage)
- Fabric.js `7.4.0` pour le moteur graphique commun aux deux éditeurs
- Sharp `0.35.5` pour la validation serveur des images et les miniatures publiques
- Cible de déploiement : Vercel + Supabase

## Démarrage

```bash
npm install
cp .env.example .env.local
# renseigner NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Les variables `NEXT_PUBLIC_*` sont publiques par conception : elles n'accordent
aucun accès tant que RLS est actif. `SUPABASE_SERVICE_ROLE_KEY` reste côté serveur
et ne doit jamais être préfixée par `NEXT_PUBLIC_`.

Sans configuration Supabase, les pages publiques fonctionnent et les pages privées
redirigent vers `/login` avec un message explicite.

## Base de données

Les migrations sont versionnées dans `supabase/migrations/`. La migration initiale
crée les tables, index, triggers de compteurs, politiques RLS, buckets Storage et
une vue publique des profils (sans le rôle). Les migrations suivantes rendent le
bucket `thumbnails` privé (Phase 4), ajoutent le suivi des uploads validés et
le retrait des écritures client sur `creations` (Phase 6), journalisent les
décisions de modération (Phase 7) et corrigent le compteur de likes pour un
visiteur non propriétaire (Phase 8).

Pour appliquer les migrations sur un projet hébergé lié (CLI Supabase `3.4.x`) :

```bash
npx supabase link --project-ref <ref>
npx supabase db push --remote
```

Sans `--remote`, la commande cible la base locale. Vérifier avec
`npx supabase migration list --remote`.

Pour un environnement local (Docker requis) :

```bash
npx supabase start
npx supabase db reset
```

> Le Gate G1 a été validé sur un Supabase **local** : la migration y est appliquée
> et Auth/RLS/Storage ont été vérifiés avec de vrais comptes. Aucun projet hébergé
> n'est lié et aucune base distante n'a été modifiée.

## Structure

```text
src/
├── app/                 # routes App Router (groupes public / auth / protected, admin, api)
├── components/          # ui, layout, auth (puis editor, library, creation…)
├── features/            # logique métier par domaine (auth, editor, projects…)
├── lib/
│   ├── supabase/        # clients navigateur, serveur, proxy, configuration
│   ├── validations/     # schémas Zod
│   ├── permissions/     # routes protégées et règles d'accès
│   ├── storage/         # validation des chemins du bucket public `creations`
│   ├── image/           # validation binaire Sharp et génération des miniatures
│   └── utils/
├── types/               # types partagés et types database
└── proxy.ts             # rafraîchissement de session + garde optimiste (Next.js 16)
```

## Sécurité

- `src/proxy.ts` rafraîchit la session via `getClaims()` et applique une redirection
  optimiste. Ce n'est **pas** l'unique garde : chaque Server Action, Route Handler
  et page privée revérifie l'identité via `src/features/auth/session.ts`.
- Les rôles sont lus depuis `public.profiles`, alimenté uniquement par le serveur ;
  le client ne peut pas modifier `role`, `status` ou les compteurs.
- Les fichiers publics et privés utilisent des buckets et des politiques Storage
  distincts.
- Aucune clé secrète n'est lue depuis un module accessible au navigateur.

## Phases

- [x] Phase 0 — audit du dépôt
- [x] Phase 1 — fondations (auth SSR, migrations, RLS, routes protégées)
- [x] Phase 2 — moteur graphique Fabric.js
- [x] Phase 3 — Meme Maker et Sticker Maker
- [x] Phase 4 — projets et sauvegarde
- [x] Phase 5 — bibliothèque publique
- [x] Phase 6 — publication, partage et téléchargements
- [x] Phase 7 — likes, favoris, signalements et administration
- [x] Phase 8 — tests E2E, audit final et procédure de déploiement

Le détail des phases est dans `docs/PHASE-0.md` à `docs/PHASE-8.md`. La roadmap
complète des phases 0 à 8, les gates et les critères de sortie sont dans
`docs/ROADMAP.md`.

## Tests et déploiement

```bash
npm test          # 42 tests unitaires Node
npm run e2e       # 11 scénarios flow + 5 sécurité/API + 15 smoke multi-navigateurs
npx tsc --noEmit
npm run lint
npm run build
```

Les scénarios Playwright sont dans `tests/e2e/` et nécessitent une instance
Supabase locale configurée via `.env.local`. La procédure Vercel + Supabase, avec
les variables d'environnement et les vérifications à exécuter sur l'hébergé, est
dans `docs/DEPLOYMENT.md`. La Phase 8 a été validée en local, sur Preview et en
production ; l'application est déployée sur
`https://sticker-meme-studio.vercel.app`.

## Git

Travail sur la branche `dev`. Aucun push direct sur `main`.

## Continuité des agents IA

`docs/AI_CONTEXT.md` est la mémoire opérationnelle du projet et
`docs/ROADMAP.md` la séquence unique des phases. OpenCode les charge
automatiquement via `opencode.jsonc`, y compris dans une nouvelle session ou avec
un autre agent. Après une reprise, utiliser `/resume` ; avant de terminer une
session de travail, utiliser `/handoff` pour mettre à jour ces documents, puis
committer sur `dev`.

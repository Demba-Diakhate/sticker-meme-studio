# Rapport — Phase 1 : Fondations

Date : 2026-11-28  
Branche : `dev` (aucune poussée vers `main` ou un distant)

## Objectif de la phase

Mettre en place les fondations techniques et de sécurité du projet avant le développement des fonctionnalités : projet Next.js/TypeScript/Tailwind, clients Supabase SSR, authentification, schéma de base de données versionné, politiques RLS, buckets Storage, routage public/protégé/admin et squelettes de pages.

## Ce qui a été réalisé

### Projet et outillage

- Initialisation d'un projet Next.js App Router avec TypeScript et Tailwind CSS.
- Versions installées et verrouillées dans `package-lock.json` :
  - Next.js `16.4.6`
  - React `19.3.0`
  - Tailwind CSS `4.3.3`
  - `@supabase/ssr` `0.12.7`
  - Zod `4.6.7`
- Ajout des scripts et de la configuration de base dans `package.json`.
- Initialisation Supabase CLI (`supabase/config.jsonc`, `supabase/.gitignore`).
- Remplacement de la page d'accueil générée par des pages réelles sans données fictives.
- Réécriture de `README.md` pour documenter l'installation, les variables d'environnement, les migrations et la roadmap par phases.
- Ajout de `.env.example` avec les variables publiques Supabase et avertissement sur la clé `service_role`.

### Supabase et authentification

- Clients Supabase :
  - `src/lib/supabase/client.ts` : client navigateur avec clé publique uniquement.
  - `src/lib/supabase/server.ts` : client serveur SSR avec cookies asynchrones.
  - `src/lib/supabase/proxy.ts` : rafraîchissement de session via `getClaims()` et garde-fou optimiste des routes protégées.
  - `src/proxy.ts` : point d'entrée Next.js 16 (remplace `middleware.ts`, déprécié).
- Actions serveur d'authentification dans `src/features/auth/actions.ts` :
  - inscription, connexion, déconnexion ;
  - demande de réinitialisation, mise à jour du mot de passe ;
  - validation Zod et retour d'erreurs par champ via `useActionState`.
- Lecture de session et garde-fous serveur dans `src/features/auth/session.ts` :
  - `getCurrentUser()` ;
  - `requireUser()` ;
  - `requireAdmin()` basé sur `public.profiles.role`.
- Route de confirmation `src/app/auth/confirm/route.ts`.
- Formulaires et pages associées :
  - `src/app/(auth)/login/page.tsx`
  - `src/app/(auth)/register/page.tsx`
  - `src/app/(auth)/forgot-password/page.tsx`
  - `src/app/(auth)/update-password/page.tsx`
  - `src/components/auth/LoginForm.tsx`
  - `src/components/auth/RegisterForm.tsx`
  - `src/components/auth/ForgotPasswordForm.tsx`
  - `src/components/auth/UpdatePasswordForm.tsx`
  - `src/components/auth/SignOutButton.tsx`

### Base de données, RLS et Storage

Migration versionnée : `supabase/migrations/20261128000000_initial_schema.sql`

Contenu :

- tables : `profiles`, `categories`, `templates`, `projects`, `creations`, `likes`, `favorites`, `downloads`, `reports`, `moderation_logs` ;
- index utiles aux requêtes de liste, filtrage et modération ;
- triggers et fonctions de mise à jour des compteurs ;
- fonction `public.is_admin()` en `SECURITY DEFINER` avec `search_path` verrouillé, source unique de vérité pour le rôle admin ;
- rôle forcé à `'user'` lors de l'inscription ;
- policies RLS sur toutes les tables applicatives ;
- buckets Storage pour les visuels et exports avec policies adaptées ;
- seed de taxonomie réelle pour `categories` ;
- aucun seed de templates : les modèles restent réservés à l'administration et ne sont pas des données factices.

### Routage et interface de base

- Routes publiques :
  - accueil, exploration, memes, stickers ;
  - conditions, confidentialité, copyright ;
  - partage public `share/[id]` avec `params` derrière `<Suspense>`.
- Routes protégées :
  - tableau de bord ;
  - éditeurs meme et sticker (squelettes) ;
  - mes créations (squelette) ;
  - favoris (squelette).
- Route admin :
  - `src/app/admin/page.tsx` protégée par `requireAdmin()` (squelette).
- Composants partagés :
  - `AuthShell.tsx`, `DashboardShell.tsx`, `ProtectedPage.tsx` ;
  - `SiteHeader.tsx`, `SiteFooter.tsx` ;
  - `Button.tsx`, `Field.tsx` ;
  - `src/lib/utils/cn.ts`.
- Pages d'erreur :
  - `src/app/error.tsx`
  - `src/app/not-found.tsx`
- Matrice des règles d'accès centralisée dans `src/lib/permissions/routes.ts`.
- Types partagés :
  - `src/types/auth.ts`
  - `src/types/database.ts` aligné sur la migration.
- Validation :
  - `src/lib/validations/auth.ts`.

## Tests et vérifications

| Commande | Résultat |
|---|---|
| `npx next typegen` | ✅ OK |
| `npx tsc --noEmit` | ✅ OK (relancé après chaque correction) |
| `npm run lint` | ✅ OK (relancé après chaque correction) |
| `npm run build` | ✅ OK après correction du pied de page, puis de nouveau après les corrections G1 |
| `npx supabase start` | ✅ OK après correction de la migration |
| `npx supabase db reset` | ✅ OK, migration appliquée sans erreur |

### Corrections apportées avant la validation

Le build échouait initialement sur `src/components/layout/SiteFooter.tsx` :

```text
Error: Route "/copyright": Next.js encountered the unstable value `new Date()`
while prerendering.
```

La valeur `new Date().getFullYear()` a été retirée du rendu serveur prérendu. Le copyright est désormais statique, ce qui est sans impact fonctionnel pour le MVP.

Corrections supplémentaires apportées lors du Gate G1 :

- `public.is_admin()` a été déplacée après la création de `public.profiles` (erreur `42P01` lors de la première migration).
- `alter table storage.objects enable row level security` a été retiré : RLS est déjà actif et la table appartient à `supabase_storage_admin` (erreur `42501`). Les policies sont créées normalement.
- `src/lib/supabase/proxy.ts` vérifie le rôle via `rpc('is_admin')` avant le rendu de `/admin` ; un utilisateur non admin est redirigé en `307` vers `/dashboard`. `requireAdmin()` reste la vérification finale dans la page.
- `src/app/admin/page.tsx` appelle `await io()` avant `requireAdmin()` : la validation JWT du SDK Supabase lit `Date.now()`, ce qui déclenchait une erreur de prerender en développement avec Cache Components activé.

### Autres ajustements techniques

- `middleware.ts` remplacé par `src/proxy.ts` pour rester compatible Next.js 16.
- Rafraîchissement de session basé sur `getClaims()`, jamais sur `getSession()`.
- `cacheComponents: true` imposant `<Suspense>` autour des lectures de `cookies()`, `searchParams` et `params`.
- Copie manuelle des cookies sur la réponse de redirection : l'API `ResponseCookies` installée n'expose pas `setAll()`.
- Mapping des erreurs Zod via `error.issues` : `z.flattenError` produisait des clés de champ non typées correctement avec la version installée.
- Régénération des types Next.js après suppression de l'ancien `src/app/page.js` généré par le scaffold.

## Validation environnement — Gate G1

Environnement observé : Supabase **local** démarré avec Docker Desktop `29.8.0`, aucun projet hébergé lié. Les clés locales sont dans `.env.local` (ignoré par Git) et ne sont pas reproduites dans ce rapport.

| Contrôle | Méthode | Résultat observé |
|---|---|---|
| Migration | `npx supabase db reset` | ✅ appliquée sans erreur |
| Inscription + jeton | API Auth locale (`signup`, puis `token?grant_type=password`) | ✅ compte test créé et session obtenue |
| Route protégée | `GET /dashboard` avec cookie de session | ✅ `200`, email du compte affiché |
| Route protégée anonyme | `GET /dashboard` sans cookie | ✅ `307` vers `/login?next=%2Fdashboard` |
| RLS entre deux comptes | Deux utilisateurs réels, requêtes REST avec leurs jetons | ✅ 8 contrôles réussis sur 8 (détails ci-dessous) |
| Non-admin sur `/admin` | `GET /admin` avec le cookie d'un compte `user` | ✅ `307` vers `/dashboard`, aucun contenu d'administration rendu |
| Admin sur `/admin` | rôle promu en SQL puis `GET /admin` | ✅ `200` avec le contenu réservé aux administrateurs ; rôle restauré ensuite |
| Buckets Storage | requête sur `storage.buckets` et `pg_policies` | ✅ 4 buckets et 9 policies présents |
| Clé de service dans le client | analyse des 22 fichiers de `.next/static` | ✅ 0 occurrence de `service_role` ni de la clé locale |
| Vérifications finales | `npx tsc --noEmit`, `npm run lint`, `npm run build` | ✅ OK |

Détail des 8 contrôles RLS réussis : insertion par le propriétaire, lecture par le propriétaire, lecture croisée vide, modification croisée sans effet, insertion pour autrui refusée, `is_admin()` faux pour un `user`, signalements invisibles pour un `user`, changement de rôle refusé.

Buckets vérifiés : `creations` et `thumbnails` publics en lecture, `templates` public en lecture, `projects` privé. Les policies couvrent la lecture publique des visuels, la propriété des projets/miniatures et l'administration des modèles.

### Non-exécuté / en attente

- Aucun test n'a été fait contre un projet Supabase **hébergé** : seul l'environnement local a été validé.
- La confirmation d'email n'a pas été exercée : les confirmations sont désactivées dans la configuration locale.
- Le flux de réinitialisation de mot de passe et l'upload réel de fichiers ne sont pas encore testés à l'exécution.
- Le premier compte admin en environnement hébergé devra être attribué manuellement en SQL, jamais via l'inscription.

## Sécurité

- Aucune clé secrète n'est versionnée ; seul `.env.example` est fourni.
- La clé `service_role` est documentée comme serveur uniquement et n'est pas utilisée dans le code applicatif.
- Le client navigateur utilise exclusivement la clé publique.
- Les actions sensibles passent par des actions serveur.
- L'accès admin est déterminé côté base via `public.is_admin()`, pas via une revendication client.
- L'inscription ne peut pas attribuer le rôle admin.
- Les routes protégées sont vérifiées côté serveur via `requireUser()` / `requireAdmin()` en plus du garde-fou du proxy.
- `/admin` est filtré avant rendu dans le proxy via `rpc('is_admin')`, avec refus en cas d'erreur (fail closed).
- Les redirections conservent les cookies de session rafraîchis.
- Les politiques RLS ont été exécutées et vérifiées avec deux comptes réels sur l'environnement local ; leur audit en environnement hébergé reste à faire.

## Décisions

- **Next.js 16** conservé avec `proxy.ts` plutôt que `middleware.ts`.
- **`@supabase/ssr`** utilisé pour la session basée cookies, sans `getSession()` dans le proxy.
- **`useActionState` + Zod** retenus pour les formulaires ; React Hook Form n'est pas installé.
- **Rôle admin** stocké dans `profiles.role` et lu via fonction SQL sécurisée.
- **Catégories** seedées comme taxonomie réelle ; **templates** laissés vides.
- **Éditeur, publication, likes/favoris et modération** restent des placeholders explicites : ils relèvent des phases suivantes et ne sont pas présentés comme terminés.

## Fichiers créés ou modifiés

### Modifiés

- `.gitignore`
- `README.md`
- `package.json`
- `package-lock.json`
- `src/app/globals.css`
- `src/app/layout.tsx`

### Supprimés

- `src/app/page.tsx` (page scaffold générée, remplacée par `src/app/(public)/page.tsx`)

### Créés

- `.env.example`
- `docs/PHASE-1.md`
- `src/proxy.ts`
- `supabase/config.jsonc`
- `supabase/.gitignore`
- `supabase/migrations/20261128000000_initial_schema.sql`
- `src/app/(auth)/**`
- `src/app/(protected)/**`
- `src/app/(public)/**`
- `src/app/admin/page.tsx`
- `src/app/auth/confirm/route.ts`
- `src/app/error.tsx`
- `src/app/not-found.tsx`
- `src/components/auth/**`
- `src/components/layout/**`
- `src/components/ui/**`
- `src/features/auth/**`
- `src/lib/permissions/routes.ts`
- `src/lib/supabase/**`
- `src/lib/utils/cn.ts`
- `src/lib/validations/auth.ts`
- `src/types/auth.ts`
- `src/types/database.ts`

## Conclusion

Les fondations sont en place et le Gate G1 est franchi sur Supabase local : migration appliquée, Auth et RLS vérifiés avec de vrais comptes, Storage inspecté, garde admin confirmée et aucun secret exposé au client. La Phase 2 (moteur graphique Fabric.js) peut démarrer ; les points non exécutés listés ci-dessus restent à vérifier lors de l'intégration avec un environnement hébergé, sans être présentés comme terminés.

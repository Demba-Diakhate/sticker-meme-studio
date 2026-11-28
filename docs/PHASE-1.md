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
| `npx tsc --noEmit` | ✅ OK |
| `npm run lint` | ✅ OK |
| `npm run build` | ✅ OK après correction du pied de page |

### Correction nécessaire pendant la phase

Le build échouait initialement sur `src/components/layout/SiteFooter.tsx` :

```text
Error: Route "/copyright": Next.js encountered the unstable value `new Date()`
while prerendering.
```

La valeur `new Date().getFullYear()` a été retirée du rendu serveur prérendu. Le copyright est désormais statique, ce qui est sans impact fonctionnel pour le MVP.

### Autres ajustements techniques

- `middleware.ts` remplacé par `src/proxy.ts` pour rester compatible Next.js 16.
- Rafraîchissement de session basé sur `getClaims()`, jamais sur `getSession()`.
- `cacheComponents: true` imposant `<Suspense>` autour des lectures de `cookies()`, `searchParams` et `params`.
- Copie manuelle des cookies sur la réponse de redirection : l'API `ResponseCookies` installée n'expose pas `setAll()`.
- Mapping des erreurs Zod via `error.issues` : `z.flattenError` produisait des clés de champ non typées correctement avec la version installée.
- Régénération des types Next.js après suppression de l'ancien `src/app/page.js` généré par le scaffold.

## Non-exécuté / en attente

Aucun projet Supabase n'est lié et aucun Docker local n'est disponible dans l'environnement courant. Par conséquent :

- la migration `20261128000000_initial_schema.sql` n'a pas encore été appliquée ;
- les policies RLS n'ont pas été exécutées ni testées contre une vraie base ;
- les buckets Storage n'ont pas été créés sur une instance réelle ;
- le flux d'inscription / connexion / confirmation n'a pas été testé à l'exécution ;
- aucune donnée réelle ni factice n'a été insérée.

Ces vérifications sont requises avant de considérer la phase comme validée en environnement cible.

## Sécurité

- Aucune clé secrète n'est versionnée ; seul `.env.example` est fourni.
- La clé `service_role` est documentée comme serveur uniquement et n'est pas utilisée dans le code applicatif.
- Le client navigateur utilise exclusivement la clé publique.
- Les actions sensibles passent par des actions serveur.
- L'accès admin est déterminé côté base via `public.is_admin()`, pas via une revendication client.
- L'inscription ne peut pas attribuer le rôle admin.
- Les routes protégées sont vérifiées côté serveur via `requireUser()` / `requireAdmin()` en plus du garde-fou du proxy.
- Les redirections conservent les cookies de session rafraîchis.
- Les politiques RLS sont définies dans la migration et doivent être auditées lors de l'application en environnement réel.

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

Les fondations statiques et compilables sont en place. La phase est prête pour une revue de code et une validation avec environnement Supabase réel ou local avant d'aborder la Phase 2 (éditeur Fabric.js et gestion des créations).

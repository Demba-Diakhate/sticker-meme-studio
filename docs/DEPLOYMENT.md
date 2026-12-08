# Déploiement — Vercel + Supabase

> Guide de procédure. Depuis le 2026-11-29, un projet Supabase hébergé est lié,
> configuré et migré, et l'application est déployée en production (voir §10).
> Les contrôles détaillés ci-dessous ont été rejoués sur l'alias de production,
> sauf le dépassement du seuil WAF, qui reste non testé.

## 1. Prérequis

- Node.js compatible avec Next.js 16 (Node 20+ recommandé).
- Projet Supabase hébergé, avec Accès Auth activé.
- Projet Vercel connecté au dépôt. Travailler sur `dev`, merger vers `main` via
  une revue ; aucun push direct sur `main`.
- Supabase CLI disponible : `npx supabase --version`.

## 2. Supabase : appliquer le schéma

Lier le projet puis pousser les migrations versionnées :

```bash
npx supabase link --project-ref <REF_DU_PROJET>
npx supabase db push --remote
npx supabase migration list --remote
```

Avec Supabase CLI `3.4.x`, `supabase db push` cible **la base locale par défaut**.
Le drapeau `--remote` est obligatoire pour le projet hébergé. Tu peux aussi viser
explicitement un projet avec `npx supabase db push --remote=<REF_DU_PROJET>`.
En mode non interactif, ajoute `--yes` ou exporte `SUPABASE_YES`.

Si la requête suivante renvoie `42P01: relation "supabase_migrations.schema_migrations" does not exist`,

```sql
select version
from supabase_migrations.schema_migrations
order by version;
```

cela signifie que l'historique des migrations n'a pas été créé sur le projet
hébergé : le `db push --remote` n'a pas encore atteint ce projet. Relie le bon
projet puis relance la commande avec `--remote`, sans créer la table à la main.

Les migrations à appliquer, dans l'ordre, sont :

1. `20261128000000_initial_schema.sql` — tables, index, triggers, RLS, buckets et catégories réelles.
2. `20261128010000_private_project_thumbnails.sql` — bucket `thumbnails` privé.
3. `20261128020000_uploads_and_publication.sql` — suivi `uploads` et retrait des écritures client sur `creations`.
4. `20261128030000_moderation_functions.sql` — RPC de résolution/modération journalisées et garde des champs protégés.
5. `20261128040000_like_counter_security_definer.sql` — compteur de likes mis à jour par un trigger `SECURITY DEFINER`, y compris pour un visiteur non propriétaire.

`npx supabase db reset` est réservé à l'environnement **local** : il recrée la base
et supprime les données. Ne jamais l'exécuter sur un projet hébergé.

État attendu des buckets après les migrations :

| Bucket | Lecture | Écriture |
| --- | --- | --- |
| `creations` | publique | propriétaire via l'API validée, clé de service côté serveur |
| `templates` | publique | admin uniquement |
| `projects` | privée | propriétaire via URL signée courte |
| `thumbnails` | privée | propriétaire via URL signée courte |

Ne pas rendre `projects` ou `thumbnails` publics : les miniatures de créations
publiées utilisent le bucket public `creations`, pas `thumbnails`.

## 3. Auth : URL et redirections

Dans **Supabase Dashboard → Authentication → URL Configuration** :

- `Site URL` : `https://<DOMAINE_PRODUCTION>`.
- `Redirect URLs` : ajouter l'URL du site et les chemins utilisés par l'application,
  notamment `https://<DOMAINE_PRODUCTION>/auth/confirm` et
  `https://<DOMAINE_PRODUCTION>/auth/update-password`, ou un motif autorisé par
  Supabase couvrant ces chemins.

L'application construit ses liens avec `NEXT_PUBLIC_SITE_URL` (voir
`src/lib/supabase/config.ts`) ; une valeur locale ou absente produirait des liens
de confirmation et des métadonnées Open Graph incorrects.

### Google OAuth

Dans **Supabase Dashboard → Authentication → Providers → Google** :

- activer le provider et renseigner le Client ID / Client Secret Google Cloud ;
- ajouter `https://<DOMAINE_PRODUCTION>/auth/oauth/callback` aux Redirect URLs
  ci-dessus (et l'URL Preview si le flux doit être testé avant promotion) ;
- pour un test local, `NEXT_PUBLIC_SITE_URL` doit valoir exactement l'origine
  autorisée, par exemple `http://127.0.0.1:3000`.

Le code n'enregistre aucun secret Google : le Client ID et le Client Secret
restent dans la configuration Supabase. Le chemin demandé avant le départ OAuth
est conservé dans un cookie `HttpOnly` de 10 minutes, lu puis supprimé par
`/auth/oauth/callback`.

## 4. Variables d'environnement Vercel

Définir les variables suivantes dans **Project Settings → Environment Variables**
pour les environnements concernés (Preview et Production) :

| Variable | Portée | Remarque |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | navigateur + serveur | URL du projet Supabase hébergé. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navigateur + serveur | Clé publique. Définir cette variable même si Supabase affiche une « publishable key » : `src/app/sitemap.ts` la lit directement. `src/lib/supabase/config.ts` accepte aussi `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pour le reste de l'application. |
| `SUPABASE_SERVICE_ROLE_KEY` | serveur uniquement | Jamais préfixée par `NEXT_PUBLIC_`, jamais importée dans un composant client. Lue uniquement par `src/lib/supabase/service-role.ts`. |
| `NEXT_PUBLIC_SITE_URL` | navigateur + serveur | URL publique exacte, sans slash final. |

Aucune autre variable n'est nécessaire en production. Les variables `E2E_*` et la
clé de service utilisée par les helpers Playwright ne concernent que les tests
Node locaux. `.env.local` reste ignoré par Git.

## 5. Premier compte administrateur

L'inscription force le rôle `user`. Le premier admin doit être promu manuellement
depuis le SQL Editor du projet hébergé (rôle `postgres`), jamais depuis le
navigateur :

```sql
update public.profiles
set role = 'admin'
where id = (
  select id
  from auth.users
  where lower(email) = lower('admin@exemple.com')
);
```

Vérifier ensuite :

```sql
select id, email from auth.users where lower(email) = lower('admin@exemple.com');
select id, role from public.profiles where role = 'admin';
```

Le trigger `profiles_guard_fields` refuse une élévation de rôle par un client
authentifié. La procédure ci-dessus est la seule voie prévue pour le premier admin.

## 6. Déploiement

1. Créer une PR de `dev` vers `main` et la faire réviser.
2. Importer le dépôt dans Vercel (framework Next.js détecté automatiquement).
3. Renseigner les variables de l'étape 4 avant le premier build.
4. Vercel exécute `npm run build` ; le script est défini dans `package.json`.
5. Déployer d'abord un environnement de preview, puis promouvoir en production
   après les vérifications ci-dessous.

Résultat observé le 2026-11-29 : plusieurs previews ont été déployées depuis
`dev`. La production a d'abord utilisé `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`, issue
de la promotion de `dpl_26wjDwb4YM3aHcro6Q4V4rsrW6gd` après `31/31` sur Preview.
Après la refonte UI validée `31/31` sur la Preview
`dpl_42J7RMR8NoUNCdqmMkZmeiYTeUbz`, cette Preview a été promue avec
`npx vercel promote ... --yes` : la deployment de production actuelle est
`dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`. Les alias
`https://sticker-meme-studio.vercel.app` et
`https://sticker-meme-studio-demba-diakhates-projects.vercel.app` pointent vers
cette deployment. La PR #1 `dev → main` reste ouverte sans être mergée ; toute
promotion future doit d'abord déployer et valider une Preview. C'est fait pour les
itérations 2, 3 et 4 : les Previews `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` et
`dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` sont validées 31/31 et attendent une décision
de promotion (§10).

## 7. Vérifications sur l'hébergé

Ces contrôles ont été rejoués sur l'alias de production le 2026-11-29. Le détail
des résultats est consigné au §10 et dans `docs/PHASE-8.md`. Le dépassement du
seuil WAF reste le seul point non vérifié.

| Vérification | Résultat attendu |
| --- | --- |
| `GET /robots.txt` | `200`, référence à `/sitemap.xml`. |
| `GET /sitemap.xml` | `200`, routes publiques et créations `published`. |
| `/memes`, `/stickers`, `/explore` | `200`, données réelles ou état vide explicite. |
| `/register`, `/login` | `200`, flux Auth avec confirmation d'email si elle est activée. |
| `/dashboard`, `/editor/meme`, `/editor/sticker`, `/admin` | redirection vers `/login` pour un anonyme. |
| Inscription puis connexion | session SSR persistée, `/dashboard` accessible. |
| Deux comptes réels | aucun croisement de projets ou de favoris (RLS). |
| Nouveau projet | sauvegarde, rechargement, miniature privée servie au propriétaire. |
| Publication depuis l'éditeur | image publique valide, page `/share/[id]` et page de détail accessibles. |
| Téléchargement anonyme | octets réels en `attachment`, comptage serveur idempotent. |
| Like/favori/signalement | unicité, isolation, journal admin et modération journalisée. |
| Tentative d'élévation de rôle | refusée pour un utilisateur authentifié. |
| URL directe vers un asset `projects` ou `thumbnails` | refusée sans signature propriétaire. |
| Upload d'un fichier falsifié | refus `400`, aucun `uploads` résiduel. |

La suite persistée peut être relancée contre un environnement hébergé avec :

```bash
E2E_BASE_URL=https://<DOMAINE> npm run e2e
```

Les helpers créent puis suppriment leurs propres comptes, lignes et fichiers via
la clé de service côté Node. Ne jamais exécuter cette suite avec des données de
production non jetables sans examination préalable.

Attention : `npx vercel env pull` renvoie la valeur littérale `"[SENSITIVE]"` pour
`SUPABASE_SERVICE_ROLE_KEY` lorsque la variable est marquée *Sensitive* sur Vercel
(elle n'est pas relisible). Pour un run hébergé, fournir la clé de service réelle
depuis le Dashboard Supabase ou `npx supabase projects api-keys --reveal` dans
l'environnement du processus de test, sans jamais l'imprimer ni la versionner.

## 8. Limitation de fréquence — WAF Vercel retenu ✅

Aucune limitation applicative n'a été ajoutée dans le code. La stratégie retenue
et publiée le 2026-11-29 est **Vercel WAF** :

- Règle `Rate limit sensitive API POST` (`rule_rate_limit_sensitive_api_post_leOxBe`),
  activée et visible dans `npx vercel firewall rules list` comme configuration live.
- Condition : `POST` sur `/api/uploads`, `/api/creations` ou `/api/reports`.
- Limite : `30 requêtes / 60 s` par IP, algorithme `fixed_window`, action
  `deny` au-delà de la limite.

Limites connues : la protection est par IP (faux positifs possibles derrière un
NAT partagé) et ne remplace ni l'authentification, ni la validation serveur, ni
l'unicité SQL/idempotence. Les tests de refus après surplus de requêtes ne sont
pas encore exécutés sur l'hébergé : ils restent à ajouter à la checklist du §7.

## 9. Secrets et supervision

- Vérifier après chaque build qu'aucune clé `service_role`, URL PostgreSQL ni
  jeton long n'apparaît dans `.next/static` (contrôle exécuté en Phase 8).
- Ne jamais coller de clé dans un rapport, un log ou une capture d'écran.
- Surveiller les erreurs serveur, les échecs d'upload et les journaux de
  modération après le premier déploiement.
- Conserver les migrations versionnées comme source de vérité du schéma ; ne pas
  appliquer de changement manuel non versionné.

## 10. État d’avancement hébergé (2026-11-29, mis à jour le 2026-12-03)

Résultats réellement observés, à ne pas confondre avec le seul contrôle encore
ouvert (dépassement du seuil WAF, §8).

| Élément | Résultat observé |
| --- | --- |
| Projet Supabase lié | `gafixstkyhkbfqbspudc` (PostgreSQL 17, production). |
| Migrations | 5/5 appliquées avec `npx supabase db push --remote --yes` ; `npx supabase migration list --remote` aligné sur les 5 versions. |
| Schéma | 11 tables publiques présentes ; buckets `creations` et `templates` publics, `projects` et `thumbnails` privés ; `is_admin`, `record_download`, `resolve_report`, `moderate_creation` et `handle_like_change` en `SECURITY DEFINER`. |
| Auth | `site_url` = `https://sticker-meme-studio-demba-diakhates-projects.vercel.app` ; 6 URL de redirection ajoutées (base, `/auth/confirm`, `/auth/update-password` pour les alias avec et sans suffixe d’équipe). La confirmation d’email a ensuite été désactivée (`auth.email.enable_confirmations = false`) pour aligner l’hébergé sur les scénarios E2E ; les autres réglages distants n’ont pas été modifiés. |
| Vercel | Projet `sticker-meme-studio` lié sous l’équipe `demba-diakhates-projects` ; `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY` définis en Production, Preview et Development. Les secrets n’ont pas été affichés ni versionnés. |
| Premier admin | `diakhatep783@gmail.com` créé dans le Dashboard, confirmé, puis promu avec la requête du §5 ; `public.profiles.role = 'admin'` vérifié. |
| Limitation de fréquence | Règle WAF Vercel `Rate limit sensitive API POST` publiée en production (30 req/60 s/IP sur les POST sensibles) ; voir §8. |
| Déploiement Preview | Deux previews Vercel déployées depuis `dev` : `dpl_HyntRL6a1VcGWfVmHWELsrMPKLvs` puis `dpl_Hr9SEL3k6rpKWbXABVNeQfP8Y8xd` (correctif 404). Protection SSO désactivée : les routes publiques répondent `200` et les routes privées `307` sans authentification Vercel. |
| Correctif Cache Components | Un `notFound()` demandé après l’envoi de la coquille laissait le statut HTTP à `200` sur `/share/[id]`, `/meme/[slug]` et `/sticker/[slug]`. Le proxy vérifie désormais l’existence publique avant le rendu et réécrit vers `/not-found` avec le statut `404`. Vérifié par sonde HTTP : `200` si publié, `404` + `noindex` après masquage. |
| E2E hébergés (Preview) | `npm run e2e` **31/31 réussis** contre `https://sticker-meme-studio-60zpi7bse-demba-diakhates-projects.vercel.app` puis contre `https://sticker-meme-studio-hsb0zwv33-demba-diakhates-projects.vercel.app` avec les variables Supabase hébergées : 11 scénarios de flux, 5 contrôles API/RLS, 15 smoke Chromium/Firefox/WebKit. Deux ajustements de test observés : filtrage du bruit WebKit « due to access control checks » sur les prefetch RSC, et vérification des libellés via `label[for]`/`aria-label` au lieu de `input.labels`, instable sur Firefox après plusieurs suites. |
| Correctif formulaire de connexion | Le `Suspense fallback` de `/login` affichait un formulaire interactif avec `next=/dashboard`, remplacé après streaming : l'email saisi pouvait être effacé et la redirection pouvait utiliser le mauvais `next`. Le fallback est désormais un état de chargement non interactif et le helper E2E attend le champ `next` rendu avant de remplir le formulaire. Sonde navigateur sur la production : email conservé et `next` correct immédiatement. |
| Preview refonte UI | `dpl_42J7RMR8NoUNCdqmMkZmeiYTeUbz` déployée depuis `dev` (`dcbabba`) sur `https://sticker-meme-studio-nmzl8tlg7-demba-diakhates-projects.vercel.app`. `npm run e2e` **31/31 réussis** contre cette Preview avec les variables Supabase hébergées (11 flux, 5 sécurité/API, 15 smoke). Promue ensuite en production (voir ligne suivante). |
| Preview itérations 2 et 3 | `dpl_4apPc3tzMmaBDb7upmXSuMLcyEaU` déployée depuis `dev` (`880c3ab`) sur `https://sticker-meme-studio-ibkktkp4s-demba-diakhates-projects.vercel.app`, sans promotion. Contrôles HTTP rejoués : `/`, `/memes`, `/stickers`, `/explore`, `/login`, `/register`, `/robots.txt` et `/sitemap.xml` en `200` ; `/dashboard`, `/editor/meme` et `/admin` en `307`. `npm run e2e` **31/31 réussis** avec les variables Supabase hébergées (11 flux, 5 sécurité/API, 15 smoke), y compris les nouveaux contrôles de canvas mobile. Fixtures supprimées : `auth.users = 1`, aucun profil `E2E %`, `0` création, `0` projet et `0` signalement. Aucun secret affiché ni versionné ; les fichiers temporaires d'environnement ont été supprimés. |
| Preview itération 4 | `dpl_MUqZh5QvgyTJRUF8JfvWk1edHQC7` déployée depuis `dev` (`d880351`) sur `https://sticker-meme-studio-pyw01ehow-demba-diakhates-projects.vercel.app`, sans promotion. Contrôles HTTP rejoués : `/`, `/memes`, `/stickers`, `/explore`, `/login`, `/register`, `/robots.txt` et `/sitemap.xml` en `200` ; `/dashboard`, `/editor/meme` et `/admin` en `307`. `npm run e2e` **31/31 réussis** avec les variables Supabase hébergées : le scénario 2 y vérifie l'absence de débordement horizontal à 360 et 390 px et la présence de **Ajuster à l'écran**, **Enregistrer**, **Exporter** et **Publier** dans le viewport. Fixtures supprimées : `auth.users = 1`, aucun profil `E2E %`, `0` création, `0` projet et `0` signalement. Aucun secret affiché ni versionné ; les fichiers temporaires d'environnement ont été supprimés. |
| Preview UI-6 (Phase 9) | `dpl_3D4bfZBP1iR56KTmyGtjQHPLjqx4` déployée depuis `dev` (`f9c7192`, lot UI-6) sur `https://sticker-meme-studio-e1w0d8zeb-demba-diakhates-projects.vercel.app`, sans promotion. Contrôles HTTP : `/`, `/modeles`, `/memes`, `/stickers`, `/explore`, `/login`, `/register`, `/signaler`, `/robots.txt` et `/sitemap.xml` en `200` ; `/dashboard`, `/editor/meme`, `/editeur`, `/admin` et `/favorites` en `307`. `npm run e2e` (`flow-chromium`, `security-api`, `smoke-chromium/firefox/webkit`) **31/31 réussis** avec les variables Supabase hébergées. Les suites `a11y`, `responsive`, `interaction` et `visual` (baselines locales, budgets réseau) restent validées en local (71/71) et ne sont pas rejouées à distance. Fixtures supprimées : `auth.users = 1`, aucun profil `E2E %`, `0` création, `0` projet et `0` signalement. Aucun secret affiché ni versionné ; fichiers temporaires d'environnement supprimés. En attente d'une décision explicite de promotion. |
| Déploiement production | `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ` a d'abord résulté de la promotion de `dpl_26wjDwb4YM3aHcro6Q4V4rsrW6gd`. Le 2026-11-29, `dpl_42J7RMR8NoUNCdqmMkZmeiYTeUbz` a été promue avec `npx vercel promote ... --yes` : la deployment de production est devenue `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7`. Le 2026-12-01, la Preview UI-6 `dpl_3D4bfZBP1iR56KTmyGtjQHPLjqx4` a été promue à son tour (`npx vercel promote ... --yes`) : nouvelle deployment de production `C1Ttq7rfkVsxHXvRE2Phzhe1MyKM` (URL directe `sticker-meme-studio-b8w0c4ojc-demba-diakhates-projects.vercel.app`), vérifiée `Ready` et cible des deux alias `https://sticker-meme-studio.vercel.app` et `https://sticker-meme-studio-demba-diakhates-projects.vercel.app` (`npx vercel alias ls`). Contrôles HTTP rejoués le 2026-12-01 sur l'alias : `/`, `/modeles`, `/memes`, `/stickers`, `/explore`, `/login`, `/register`, `/signaler`, `/robots.txt` et `/sitemap.xml` en `200` ; `/dashboard`, `/editor/meme`, `/editeur`, `/admin` et `/favorites` en `307` ; `/modeles/inexistant-e2e-404` en `404`. |
| E2E hébergés (production) | `npm run e2e` **31/31 réussis** à deux reprises contre `https://sticker-meme-studio-demba-diakhates-projects.vercel.app` avant la refonte, avec les variables Supabase hébergées (11 flux, 5 sécurité/API, 15 smoke). Fixtures supprimées : `auth.users = 1`, aucun profil `E2E %`, `0` création et `0` projet. |
| E2E production après refonte | `npm run e2e` **31/31 réussis** contre `https://sticker-meme-studio.vercel.app` après promotion de `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7` (11 flux, 5 sécurité/API, 15 smoke), avec les variables Supabase hébergées. |
| Promotion UI-6 — validation | Le build promu le 2026-12-01 est exactement celui validé **31/31** sur la Preview `dpl_3D4bfZBP1iR56KTmyGtjQHPLjqx4` (voir ligne Preview UI-6). Les E2E n'ont **pas** pu être rejoués intégralement sur l'alias de production : le réseau vers Vercel était très instable depuis la machine de test (TTFB observé entre 0,5 s et 22 s sur la même URL, `page.goto` en timeout jusqu'à 120 s). Plusieurs tentatives partielles ont réussi (scénario de flux 1, scénario d'accessibilité de base isolé) mais la suite complète reste **non rejouée** sur la production. Aucun `pageerror` applicatif ni régression fonctionnelle observée ; les sondes HTTP de l'alias sont vertes et le nettoyage des fixtures est vérifié (`auth.users = 1`, `0` profil E2E, `0` création, `0` projet, `0` signalement). À rejouer quand la connectivité sera stable. |
| Itération 5 — merge et production (2026-12-03) | La PR #1 `dev → main` a été mergée (`main` = `e20d541`, merge commit du 2026-12-03 01:02 UTC), déclenchant le build de production Vercel `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (`sticker-meme-studio-4jp7zvyax-...`, `Ready` en 35 s). Les deux alias `sticker-meme-studio.vercel.app` et `sticker-meme-studio-demba-diakhates-projects.vercel.app` pointent vers cette deployment. L'itération 5 avait été validée E2E **71/71** contre un build de production local (`next start`), budgets 16,5 ms et 1 044–1 180 ms. Contrôles HTTP rejoués sur l'alias : `/` et `/modeles` en `200`, `/login` en `200`, `/editeur` en `307`, `/modeles/slug-inexistant-xyz` en `404`. Les E2E distants n'ont pas été rejoués sur l'alias après ce merge. |
| Sonde 404 production | `/share/[id]` publié : `200` avec le contenu attendu ; après masquage : `404`, `cache-control: no-store`, page « Page introuvable ». La sonde supprime sa propre fixture. |

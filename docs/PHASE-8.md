# Rapport — Phase 8 : Finalisation

> Branche `dev` — 2026-11-29. Phase 8 terminée **en local, sur Preview et en
> production hébergée**.
> Ce rapport ne consigne que des tests réellement exécutés et observés.

## Objectif

Verrouiller le MVP avec une suite E2E persistée, des vérifications
multi-navigateurs/responsive, un audit SEO/accessibilité/sécurité, une procédure
de déploiement et un rapport final sans résultat supposé.

## Périmètre exécuté

- Suite Playwright persistée dans `tests/e2e/`, avec configuration dans
  `playwright.config.ts` et scripts `npm run e2e` / `npm run e2e:install`.
- 11 scénarios obligatoires de la roadmap exécutés de bout en bout en Chromium.
- Vérifications smoke en Chromium, Firefox et WebKit aux largeurs 390, 820 et
  1440 px.
- Contrôles API/RLS persistés côté Node avec `security-api`.
- Audit des secrets dans le bundle client, SEO (`robots.txt`, `sitemap.xml`),
  accessibilité de base et états de chargement.
- Procédure de déploiement dans `docs/DEPLOYMENT.md`.

## Fichiers créés ou modifiés

### Créés

- `playwright.config.ts` — projets `flow-chromium`, `security-api`,
  `smoke-chromium`, `smoke-firefox`, `smoke-webkit` ; serveur Web Next.js sur
  `http://127.0.0.1:3000`.
- `tests/e2e/env.ts`, `tests/e2e/support.ts` — chargement `.env.local` côté Node,
  fixtures Supabase, connexion, nettoyage des comptes/lignes/fichiers, lecture
  PNG et contrôle de débordement horizontal.
- `tests/e2e/flow.spec.ts` — 11 scénarios obligatoires, exécutés en série.
- `tests/e2e/security.spec.ts` — 5 contrôles API/RLS/upload.
- `tests/e2e/smoke.spec.ts` — responsive, accessibilité et SEO de base.
- `src/app/sitemap.ts` — sitemap des pages publiques et des créations
  `published`, lecture anonyme via RLS et cache `cacheLife('hours')`.
- `src/app/robots.ts` — `allow: /`, `disallow` des routes privées et API,
  référence au sitemap.
- `supabase/migrations/20261128040000_like_counter_security_definer.sql` —
  correction du compteur de likes pour un visiteur non propriétaire.
- `docs/DEPLOYMENT.md` — procédure Vercel + Supabase et vérifications sur
  l'hébergé.
- `docs/PHASE-8.md` — ce rapport.

### Modifiés

- `package.json` / `package-lock.json` — `@playwright/test` `1.65.1`, scripts
  `e2e` et `e2e:install`.
- `next.config.ts` — `allowedDevOrigins: ['127.0.0.1']` pour le serveur de dev
  Next.js sollicité par Playwright ; réglage de développement uniquement.
- `src/app/layout.tsx` — `data-scroll-behavior="smooth"` sur `<html>`, comme
  demandé par le guide Next.js 16.
- `src/components/projects/SaveDialog.tsx` — le projet en attente passe d'une
  référence à un état React pour relancer le chargement si la réponse HTTP arrive
  après que le canvas est prêt.
- `.gitignore` — exclusion des artefacts Playwright générés.
- `src/lib/supabase/proxy.ts` — vérification publique avant rendu sur
  `/share/[id]`, `/meme/[slug]` et `/sticker/[slug]` pour renvoyer un vrai `404`
  sous Cache Components (un `notFound()` streamé laissait le statut à `200`).
- `tests/e2e/smoke.spec.ts` — contrôle des libellés via `label[for]`/`aria-label`
  au lieu de `input.labels`, instable sur Firefox après plusieurs suites.
- `src/app/(auth)/login/page.tsx` — fallback `<Suspense>` non interactif pour ne
  pas afficher un formulaire avec un `next` par défaut avant le streaming.
- `tests/e2e/support.ts` — le helper de connexion attend le champ `next` rendu
  avant de remplir le formulaire et précise sa valeur en cas d'échec.
- `docs/ROADMAP.md`, `docs/AI_CONTEXT.md`, `README.md` — clôture de phase et
  continuité.

## Migration appliquée

`npx supabase db reset` a réussi et appliqué les cinq migrations, y compris la
nouvelle `20261128040000_like_counter_security_definer.sql`. La sortie a aussi
indiqué `no files matched pattern: supabase/seed.sql` ; aucun fichier de seed
n'est prévu et ce message n'est pas une erreur d'application.

La nouvelle migration rend `public.handle_like_change()` `SECURITY DEFINER`.
Sans elle, l'insertion du like réussissait mais la mise à jour de `creations`
était refusée par la RLS `creations_update_own_or_admin` quand le visiteur n'était
pas propriétaire : `likes_count` restait à `0`. Le compteur reste écrit uniquement
par le trigger côté serveur.

## Matrice des tests réellement exécutés

| Commande / suite | Portée | Résultat observé |
| --- | --- | --- |
| `npm test` | 7 fichiers Node de validation (éditeur, projets, bibliothèque, image, storage, publication, modération) | **42/42 réussis**, 0 échec. |
| `npx tsc --noEmit` | TypeScript complet | réussi, aucune erreur. |
| `npm run lint` | ESLint | réussi, aucune erreur. |
| `npm run build` | Build de production Next.js 16 / Turbopack | réussi ; 33 pages générées, `/robots.txt` statique, `/sitemap.xml` avec `1h` revalidate / `1d` expire. |
| `npx supabase db reset` | Supabase local | réussi ; 5 migrations appliquées. |
| `npm run e2e` | Suite Playwright complète | **31 réussis, 0 échec** : 11 flow + 5 sécurité + 15 smoke. |

### Scénarios obligatoires — `flow-chromium` (11/11)

| # | Scénario | Résultat |
| --- | --- | --- |
| 1 | Inscription puis connexion | ✅ réussi |
| 2 | Accès au Meme Maker | ✅ réussi |
| 3 | Création d'un meme | ✅ réussi |
| 4 | Sauvegarde du projet | ✅ réussi |
| 5 | Rechargement du projet | ✅ réussi |
| 6 | Export image et JSON | ✅ réussi |
| 7 | Publication depuis l'éditeur | ✅ réussi |
| 8 | Consultation de la page publique | ✅ réussi |
| 9 | Téléchargement par un autre utilisateur | ✅ réussi |
| 10 | Signalement par un autre utilisateur | ✅ réussi |
| 11 | Intervention administrative | ✅ réussi |

Le scénario 6 vérifie les octets PNG réels (signature et dimensions) et le
document JSON réexporté. Le scénario 9 télécharge depuis le compte d'un autre
utilisateur. Le scénario 11 passe par l'interface d'administration et la RPC
journalisée. Les fixtures sont supprimées en fin de suite par
`cleanupFixtureUsers()`.

### Sécurité/API — `security-api` (5/5)

| Contrôle | Résultat observé |
| --- | --- |
| Anonyme sur routes privées et tables internes | `401` sur `/api/projects`, `/api/favorites` et `/api/admin/reports` ; `uploads`, `reports`, `moderation_logs` et `projects` renvoient une liste vide en lecture anonyme. |
| Isolation des projets | le propriétaire obtient `200`, le visiteur `404`, l'anonyme `401`. |
| Likes/favoris | doubles requêtes idempotentes, `viewer` cohérent, `likes_count = 1` en base puis `0` après unlike, favoris isolés entre les deux comptes. |
| Administration | `403` JSON pour un non-admin, tentative d'élévation refusée avec `P0001`, rôle restant `user` en base. |
| Upload | `401` anonyme, `400` pour un faux PNG, aucune ligne `uploads` résiduelle pour le visiteur. |

### Responsive, accessibilité et SEO — smoke (5 scénarios × 3 navigateurs = 15/15)

| Scénario | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| Responsive mobile (390 × 844) sur pages publiques et auth | ✅ | ✅ | ✅ |
| Responsive tablette (820 × 1180) | ✅ | ✅ | ✅ |
| Responsive desktop (1440 × 900) | ✅ | ✅ | ✅ |
| Accessibilité de base : un seul `h1`, boutons et champs nommés, images avec `alt` | ✅ | ✅ | ✅ |
| SEO de base : `/robots.txt` `200` avec sitemap, `/sitemap.xml` `200` avec routes publiques | ✅ | ✅ | ✅ |

Chaque scénario responsive vérifie aussi que `/editor/meme` redirige vers
`/login` pour un anonyme, qu'aucun `pageerror` n'est émis et que le document ne
déborde pas horizontalement (`scrollWidth - innerWidth <= 1`).

## Audit sécurité final

- **Secrets** : 28 fichiers dans `.next/static` (1,2 Mo) analysés après le build.
  Aucune correspondance pour `service_role`, `SUPABASE_SERVICE_ROLE_KEY`,
  `sb_secret_`, jeton JWT long ou URL PostgreSQL. Le client de service reste
  `server-only` ; les fixtures Playwright utilisent la clé de service uniquement
  dans le processus Node.
- **RLS** : vérifiée par les 5 tests `security-api` et par les scénarios 9 à 11
  du flow. Aucune élévation de rôle, aucun croisement de projets/favoris, aucun
  accès anonyme aux routes privées.
- **Uploads** : signature binaire, taille et dimensions déjà validées en Phase 6 ;
  le test persisté confirme le refus d'un faux PNG et l'absence de ligne résiduelle.
- **Compteurs** : le défaut de `likes_count` pour un non-propriétaire a été trouvé
  par le test persisté, corrigé par migration, puis revérifié.
- **Limitation de fréquence** : aucune limitation applicative dans le code. La
  décision retenue et publiée le 2026-11-29 est une règle WAF Vercel (30 req/60 s/IP
  sur les POST de `/api/uploads`, `/api/creations` et `/api/reports`) ; voir
  `docs/DEPLOYMENT.md` §8. Le refus au-delà du seuil n'a pas été testé sur l'hébergé.
- **Erreurs** : les messages d'erreur des formulaires sont vérifiés de façon
  indirecte par le helper de connexion, qui n'échoue plus sur l'annonceur vide de
  Next.js et remonte uniquement les alertes non vides.

## SEO, accessibilité et performance

- `sitemap.ts` n'utilise ni clé de service ni cookie : lecture anonyme soumise à
  la RLS, limitée à 1000 créations publiées, avec cache d'une heure.
- `robots.ts` interdit `/admin`, `/dashboard`, `/editor/`, `/favorites`,
  `/my-creations` et `/api/`.
- Les métadonnées par création et `/share/[id]` avaient été vérifiées en Phase 6 ;
  la Phase 8 vérifie seulement la disponibilité des fichiers SEO globaux.
- Accessibilité : contrôle automatisé de base uniquement. Aucun audit axe ni
  test lecteur d'écran complet n'a été exécuté.
- Performance : build de production réussi, 33 pages générées et sitemap en
  cache. Aucune mesure Lighthouse, LCP ou CLS n'a été exécutée. Les états de
  chargement ont été traversés par les scénarios E2E (canvas prêt, sauvegarde,
  publication) sans `pageerror` sur les pages smoke.

## Échecs observés puis corrigés pendant la phase

1. Le canvas restait sur `Chargement du canvas…` : origine de dev `127.0.0.1`
   bloquée pour HMR. Corrigé par `allowedDevOrigins`.
2. Le helper de connexion lisait une alerte `role="alert"` vide (annonceur de
   route Next.js). Corrigé pour n'échouer que sur une alerte non vide.
3. Le scénario 4 cherchait le succès dans un dialogue devenu « Mettre à jour le
   projet ». Corrigé pour cibler le statut indépendamment du titre.
4. Le scénario 5 ne rechargeait pas le projet : la réponse HTTP pouvait arriver
   après `snapshot.ready`. Corrigé dans `SaveDialog`.
5. Le test `security-api` a révélé le compteur de likes à `0` pour un non-propriétaire.
   Corrigé par la migration `20261128040000`.
6. En production, le formulaire de connexion du `Suspense fallback` était remplacé
   par le formulaire streamé pendant la saisie, effaçant l'email et pouvant
   utiliser `next=/dashboard` au lieu du `next` demandé. Corrigé par un fallback
   non interactif et une attente explicite du champ `next` dans le helper E2E.

La suite finale `npm run e2e` a été relancée après ces corrections : 31/31 en
local, sur Preview et deux fois sur la production hébergée.

## Suite hébergée (2026-11-29)

Après la clôture locale, un environnement hébergé a été configuré puis déployé en
Preview ; ces résultats s'ajoutent à la matrice locale ci-dessus.

- Supabase hébergé `gafixstkyhkbfqbspudc` lié, 5 migrations appliquées avec
  `npx supabase db push --remote --yes`, schéma/buckets/fonctions vérifiés en
  lecture seule. URL Auth configurées et confirmation d'email désactivée pour
  aligner les comptes E2E.
- Projet Vercel `sticker-meme-studio` lié (équipe `demba-diakhates-projects`), 4
  variables définies, protection SSO désactivée pour la Preview, premier compte
  admin créé puis promu via SQL, règle WAF publiée.
- Deux previews déployées depuis `dev` : `dpl_HyntRL6a1VcGWfVmHWELsrMPKLvs` puis
  `dpl_Hr9SEL3k6rpKWbXABVNeQfP8Y8xd` avec le correctif `404`.
- Correctif Cache Components : un `notFound()` après l'envoi de la coquille
  gardait le statut `200` sur les pages de détail. Le proxy vérifie maintenant
  l'existence publique avant le rendu et réécrit vers `/not-found` en `404` avec
  `no-store` et `x-robots-tag: noindex`. Sonde HTTP : `200` si publié, `404` après
  masquage de la création.
- `npm run e2e` **31/31 réussis** contre
  `https://sticker-meme-studio-60zpi7bse-demba-diakhates-projects.vercel.app`
  avec les variables Supabase hébergées : 11 flux, 5 sécurité/API, 15 smoke.
  Deux ajustements de test observés : bruit WebKit « due to access control checks »
  sur les prefetch RSC filtré, et libellés vérifiés via `label[for]`/`aria-label`.
- `npm test` 42/42, `npx tsc --noEmit`, `npm run lint` et `npm run build` relancés
  après le correctif proxy et la dernière modification de test, tous réussis.
- Promotion en production : `npx vercel deploy --prod` (`dpl_A4Mzuk86yrhCuNTbTHCU3cRxhyXd`)
  puis, après un correctif de connexion, `npx vercel promote` de
  `dpl_26wjDwb4YM3aHcro6Q4V4rsrW6gd` vers `dpl_7yShBjuBgZjMwffM3K6iov9ZLahJ`.
  Les alias `https://sticker-meme-studio.vercel.app` et
  `https://sticker-meme-studio-demba-diakhates-projects.vercel.app` pointaient
  vers cette deployment à la fin de la Phase 8. Le 2026-11-29, la refonte UI a
  ensuite été promue vers `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7` (voir
  `docs/DEPLOYMENT.md` §10) ; c'est la deployment de production actuelle.
- Instabilité E2E diagnostiquée en production : le `Suspense fallback` de `/login`
  affichait un formulaire interactif avec `next=/dashboard`, remplacé environ
  500 ms plus tard par le formulaire streamé. Une saisie immédiate pouvait être
  effacée et la redirection utiliser le mauvais `next` (deux runs partiels :
  24/31 puis 28/31, sans alerte d'erreur). Sonde navigateur : à `t≈650 ms`,
  `next=/dashboard` et email saisi ; à `t≈1 150 ms`, `next=/share/...` et email vidé.
  Le fallback est maintenant un simple état de chargement non interactif et le
  helper E2E vérifie le champ `next` rendu avant la saisie ; sonde rejouée sur la
  production corrigée : email conservé et `next` correct.
- `npm run e2e` **31/31 réussis** contre la production, deux fois consécutivement,
  avec les variables Supabase hébergées (11 flux, 5 sécurité/API, 15 smoke).
  `npm test` 42/42, `npx tsc --noEmit`, `npm run lint`, `npm run build` et la suite
  locale 31/31 ont été relancés après le correctif de connexion, tous réussis.
- Contrôles HTTP de production sur les deux alias : `200` pour les pages
  publiques, `robots.txt`, `sitemap.xml`, `/login` et `/register` ; `307` pour
  `/dashboard`, `/editor/meme` et `/admin` sans session. Sonde `/share/[id]` :
  `200` publié puis `404` + `no-store` après masquage. Fixtures supprimées
  (`auth.users = 1`, aucun profil `E2E %`, `0` création et `0` projet).

## Limites et décisions à valider

- Supabase local, Preview et production vérifiés ; la confirmation d'email a été
  désactivée sur l'hébergé, l'upload/publication distants et la RLS applicative
  ont été traversés par les E2E 31/31 dans les deux environnements hébergés.
- Aucun navigateur réel iOS/Android : WebKit de Playwright uniquement.
- Aucune mesure Lighthouse/Core Web Vitals, aucun audit axe complet.
- Limitation de fréquence : WAF Vercel publié ; le dépassement de seuil n'a pas
  été testé sur l'hébergé.
- Google OAuth non activé (option hors périmètre retenu).
- Dépendance de test ajoutée : `@playwright/test` `1.65.1`, nécessaire aux 11
  scénarios persistés ; aucune dépendance d'exécution ajoutée en Phase 8.

## Matrice des critères finaux (§20)

Les points ci-dessous ont été observés en local au cours des phases 1 à 8, puis
rejoués sur la production hébergée.

| Critère | État et preuve |
| --- | --- |
| Comptes fonctionnels | ✅ flow scénario 1, security-api. |
| Éditeurs fonctionnels | ✅ flow scénarios 2 et 3 ; phases 2 et 3. |
| Projets sauvegardés et restaurés | ✅ flow scénarios 4 et 5. |
| Exports corrects | ✅ flow scénario 6 ; phases 2 et 3. |
| Stickers avec transparence conservée | ✅ vérifié en Phase 3 (PNG/RGBA, alpha 0). |
| Créations publiées immédiatement | ✅ flow scénario 7 ; phase 6. |
| Pages publiques fonctionnelles | ✅ flow scénario 8, smoke responsive et SEO. |
| Téléchargement fonctionnel | ✅ flow scénario 9, téléchargement par un autre compte. |
| Partage fonctionnel avec les solutions disponibles | ✅ phase 6 ; aucun partage Instagram annoncé. |
| Bibliothèque opérationnelle | ✅ phase 5 et smoke `/memes`, `/stickers`, `/explore`. |
| Likes et favoris fonctionnels | ✅ security-api, unicité et isolation. |
| Signalements fonctionnels | ✅ flow scénario 10. |
| Administration opérationnelle | ✅ flow scénario 11 et `403` JSON security-api. |
| RLS testée | ✅ security-api (5/5) et scénarios inter-comptes. |
| Routes privées protégées | ✅ smoke redirection `/login` et `401` API anonyme. |
| Site responsive | ✅ 390/820/1440 sur Chromium, Firefox et WebKit. |
| Tests critiques passés | ✅ `npm test` 42/42, `npm run e2e` 31/31, tsc/lint/build au vert. |
| Déploiement documenté | ✅ `docs/DEPLOYMENT.md` ; Preview et production déployées, E2E 31/31 en local, sur Preview et sur production (deux runs). |

## Conclusion

La Phase 8 est terminée en local, sur Preview et en production : la suite E2E
persistée couvre les 11 scénarios obligatoires, les contrôles multi-navigateurs et
la matrice finale sont observés dans les trois environnements. La configuration
Supabase/Vercel, le premier admin et la limitation de fréquence sont en place.
Les seuls points non vérifiés restent le dépassement du seuil WAF, les audits
axe/Lighthouse complets et les navigateurs réels iOS/Android.

> Détails des suites hébergées dans `docs/DEPLOYMENT.md` §10.

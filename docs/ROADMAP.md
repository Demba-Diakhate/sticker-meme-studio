# Roadmap d'exécution — Meme & Sticker Studio

> Document directif pour éviter la dispersion : **une seule phase active à la fois**.
> Source : `C:\Users\DELL\Downloads\MEME & STICKER STUDIO.md` §19, §20 et §21.
> Dernière mise à jour : 2026-12-03 — branche `dev`.

## Règle de séquencement

1. Ne travailler que sur la phase marquée `🟡 EN COURS`.
2. Ne pas ouvrir une phase suivante tant que le `Gate` de la phase courante n'est pas franchi.
3. Toute phase terminée produit un rapport `docs/PHASE-N.md` avec : fonctionnalités, fichiers créés/modifiés, migrations, tests exécutés/réussis/échoués, problèmes et décisions à valider.
4. Toute erreur critique non résolue bloque la phase suivante.
5. Aucune fonctionnalité hors MVP n'est implémentée sans accord explicite.
6. Aucune phase n'est déclarée terminée uniquement parce que le code compile : les critères de sortie et les tests doivent être observés.

Statuts utilisés : ✅ terminé · 🟡 en cours · ⛔ bloqué · ⬜ à faire.

## Synthèse

| Ordre | Phase | Objectif | Statut | Dépendance | Livrable | Rapport |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | Audit | Comprendre l'existant et cadrer le plan | ✅ terminé | — | Rapport d'audit + plan | `docs/PHASE-0.md` |
| 1 | Fondations | Auth SSR, schéma, RLS, routes protégées | ✅ terminé | Phase 0 | Auth fonctionnelle | `docs/PHASE-1.md` |
| G1 | Gate environnement | Appliquer la migration et valider Auth/RLS/Storage | ✅ franchi (local) | Supabase lié ou local | Environnement vérifié | Section ci-dessous |
| 2 | Moteur graphique | Canvas Fabric.js et interactions communes | ✅ terminé | G1 | Éditeur graphique fonctionnel | `docs/PHASE-2.md` |
| 3 | Meme Maker / Sticker Maker | Formats, outils spécifiques, exports | ✅ terminé | Phase 2 | Deux éditeurs opérationnels | `docs/PHASE-3.md` |
| 4 | Projets et sauvegarde | JSON Fabric, restauration, miniatures | ✅ terminé | Phase 3 | Projets personnels complets | `docs/PHASE-4.md` |
| 5 | Bibliothèque | Catégories, modèles, découverte, filtres | ✅ terminé | Phase 1 + 4 | Bibliothèque publique | `docs/PHASE-5.md` |
| 6 | Publication et partage | Upload, validation, publication, SEO, download | ✅ terminé | Phases 4 et 5 | Cycle création → partage | `docs/PHASE-6.md` |
| 7 | Interactions et administration | Likes, favoris, signalements, modération | ✅ terminé | Phase 6 | Application administrable | `docs/PHASE-7.md` |
| 8 | Finalisation | Tests, performance, SEO, responsive, déploiement | ✅ terminé (local, Preview et production) | Phase 7 | MVP validé et déployé en production | `docs/PHASE-8.md` |
| 9 | Refonte UI complète | Interface « façon Canva » selon `UI_SPEC.md`, lots UI-0 à UI-6 + itération 5 de conformité stricte, P0 + P1 + P2 | ✅ terminé (local et production) | Phase 8 | Interface alignée sur la spécification, E2E 71/71 contre le build de production ; production `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` déployée le 2026-12-03 | `docs/UI-REFONTE.md` § Phase 9 |

## Périmètre verrouillé du MVP

### À implémenter

- Authentification email/mot de passe, session SSR, routes protégées.
- Moteur graphique unique Fabric.js pour meme et sticker.
- Meme Maker : carré `1080×1080`, portrait `1080×1350`, paysage `1200×675`.
- Sticker Maker : fond transparent, PNG/WEBP, export PNG transparent, cible WhatsApp `512×512`.
- Projets personnels sauvegardés en JSON Fabric.js, images dans Storage, jamais de `blob:` persistant.
- Bibliothèque publique : catégories, modèles actifs, recherche, filtres, pages de créations.
- Publication instantanée après validation technique, pages publiques, Open Graph, partage et téléchargement.
- Likes, favoris, signalements, administration et historique de modération.
- Responsive desktop/tablette/mobile, accessibilité, SEO et statistiques essentielles.

### Explicitement exclu du MVP

IA générative, suppression d'arrière-plan par IA, génération automatique de memes/stickers, GIF et stickers animés, messagerie privée, commentaires, abonnements entre utilisateurs, collaboration temps réel, marketplace payante, API publique commerciale, application mobile native.

Ces éléments sont hors roadmap et ne doivent pas être « préparés » par des fonctionnalités factices.

## Architecture cible récapitulative

```text
src/app/
  (public)/        page, memes, stickers, explore, meme/[slug], sticker/[slug], share/[id]
  (auth)/          login, register, forgot-password, update-password
  (protected)/     dashboard, editor/meme, editor/sticker, my-creations, favorites
  admin/
  api/             projects, creations, uploads, likes, favorites, reports, downloads
src/components/    ui, layout, editor, meme, sticker, library, creation, sharing, admin
src/features/      auth, editor, projects, creations, library, moderation, users
src/lib/           supabase, validations, permissions, storage, image, utils
src/hooks/         use-editor.ts
supabase/migrations/
docs/              PHASE-0..8.md, AI_CONTEXT.md, ROADMAP.md
```

La structure existante est conservée ; les dossiers ci-dessus sont créés uniquement lorsqu'une phase en a besoin.

---

## Phase 0 — Audit du projet ✅

**Objectif** : examiner l'existant avant tout changement.

**Fait** : dépôt vide au départ, sans framework, git, schéma ni fonctionnalité. Stack imposée par le cahier des charges retenue et validée : Next.js 16, React 19, Tailwind 4, TypeScript, Supabase SSR, Fabric.js et Sharp différés.

**Livrable** : `docs/PHASE-0.md`.

**Gate G0** : plan d'exécution présenté et validé par l'utilisateur (`"Valider — Phase 1 (recommandé)"`).

---

## Phase 1 — Fondations ✅ terminé

**Objectif** : authentification SSR fonctionnelle, schéma versionné, RLS, Storage, routes protégées, layout principal.

### Tâches

- [x] Inventorier la stack et les versions installées.
- [x] Configurer les clients Supabase navigateur/serveur/proxy et les cookies sécurisés.
- [x] Implémenter inscription, connexion, déconnexion, reset et confirmation.
- [x] Créer `profiles`, `categories`, `templates`, `projects`, `creations`, `likes`, `favorites`, `downloads`, `reports` et `moderation_logs` dans la migration initiale.
- [x] Activer RLS et créer `public.is_admin()` en `SECURITY DEFINER`.
- [x] Créer les buckets Storage et leurs policies.
- [x] Mettre en place les routes publiques, protégées et admin avec garde serveur.
- [x] Créer le layout principal et les pages d'erreur.
- [x] Documenter dans `docs/PHASE-1.md`.
- [x] Appliquer la migration sur un projet Supabase lié ou local (Supabase local).
- [x] Vérifier l'inscription/connexion à l'exécution.
- [x] Vérifier le comportement RLS avec deux utilisateurs réels.
- [x] Vérifier l'accès aux buckets et l'absence de fuite via URL publique (bundle client analysé).

**Livrable** : application avec authentification fonctionnelle.

**Gate G1** : voir section suivante. Ne pas démarrer la Phase 2 avant franchissement.

---

## Gate G1 — Validation environnement ✅ franchi (local)

**Objectif** : transformer le code de fondations en fondations réellement vérifiées.

### Conditions obligatoires

- [x] Un projet Supabase est lié (`npx supabase link --project-ref <ref>`) **ou** Supabase local démarre (`npx supabase start`, Docker requis) — **local retenu**.
- [x] `npx supabase db push` ou `npx supabase db reset` applique `20261128000000_initial_schema.sql` sans erreur.
- [x] Un compte test `user` peut s'inscrire, se connecter, atteindre `/dashboard` et se déconnecter.
- [x] Un second compte test ne peut pas lire les projets/favoris du premier.
- [x] Un compte non admin ne peut pas accéder à `/admin` ni modifier un rôle.
- [x] Les buckets `creations`, `thumbnails`, `projects`, `templates` existent et appliquent les policies attendues.
- [x] Aucune clé `service_role` n'apparaît dans le bundle client.
- [x] Les commandes `npx tsc --noEmit`, `npm run lint`, `npm run build` repassent après les ajustements.

Résultats détaillés et limites de la validation : `docs/PHASE-1.md`. Le gate est franchi pour l'environnement **local** uniquement ; un projet hébergé devra être revérifié avant déploiement.

**En cas d'échec** : corriger la Phase 1, mettre à jour `docs/PHASE-1.md` et `docs/AI_CONTEXT.md`, puis reprendre le gate. Ne pas avancer.

---

## Phase 2 — Moteur graphique ✅ terminé

**Objectif** : un moteur Fabric.js unique, réutilisable par les deux éditeurs.

### Tâches

- [x] Installer Fabric.js et documenter la version exacte (`7.4.0`).
- [x] Créer `src/hooks/use-editor.ts` comme unique source d'état et de commandes Fabric.
- [x] Créer `src/components/editor/` : `EditorLayout`, `Toolbar`, `Sidebar`, `EditorCanvas`, `Properties`, `Layers`, `History`, `TextControls`, `ImageControls`, `ShapeControls`, `ExportDialog`.
- [x] Initialiser/détruire le canvas selon le cycle de vie React ; charger les composants Fabric côté client.
- [x] Implémenter ajout de texte, image, forme et emoji.
- [x] Implémenter sélection simple/multiple, déplacement, resize, rotation, duplication, suppression, verrouillage.
- [x] Implémenter calques, annulation/rétablissement et zoom.
- [x] Implémenter import d'images locales avec limites de dimensions et de nombre d'éléments.
- [x] Valider toute URL de ressource externe avant utilisation.
- [x] Implémenter les formats d'export génériques (JSON Fabric + image).

### Critères de sortie

- Le canvas fonctionne sur desktop, tablette et mobile.
- Aucune logique Fabric n'est dispersée dans des composants indépendants.
- Le canvas est correctement nettoyé au démontage.
- Les limites de performance sont documentées et appliquées.
- Tests unitaires : validation JSON, dimensions, nombre d'éléments, props autorisées.
- Test manuel : ajout, sélection, transformation, annulation, rétablissement, zoom.

**Livrable** : `docs/PHASE-2.md` + éditeur graphique fonctionnel. Résultats détaillés et tests observés dans ce rapport.

---

## Phase 3 — Meme Maker et Sticker Maker ✅ terminé

**Objectif** : configurer le moteur commun pour deux produits distincts.

Les deux routes reposent sur `EditorLayout` et le hook unique `useEditor`. Les contrôles texte (taille, alignement, contour, ombre), la gomme manuelle du sticker, l'export transparent et la variante WhatsApp `512×512` sont livrés et vérifiés dans le navigateur. Détails et tests observés : `docs/PHASE-3.md`.

### Tâches

- [x] Meme Maker : formats `1080×1080`, `1080×1350`, `1200×675` sélectionnables.
- [x] Meme Maker : contrôles texte adaptés (taille, alignement, contour, ombre).
- [x] Sticker Maker : canvas carré, fond transparent par défaut.
- [x] Sticker Maker : import PNG/WEBP, texte, contours, ombres, formes et gomme manuelle.
- [x] Sticker Maker : export PNG transparent par défaut et variante `512×512` pour WhatsApp.
- [x] Vérifier poids, transparence et dimensions des fichiers générés.
- [x] Créer les pages `/editor/meme` et `/editor/sticker` réelles à partir des placeholders.

### Critères de sortie

- Deux éditeurs opérationnels avec le même moteur, sans duplication de logique.
- Les fichiers exportés sont ouverts et vérifiés (dimensions, format, transparence).
- Les formats non autorisés sont refusés avec message clair.
- Tests E2E partiels : créer un meme, créer un sticker, exporter chacun.

**Livrable** : `docs/PHASE-3.md` + deux éditeurs opérationnels.

---

## Phase 4 — Projets et sauvegarde ✅ terminé

**Objectif** : sauvegarder, restaurer, lister et supprimer les projets personnels.

### Tâches

- [x] Vérifier/adapter la table `projects` déjà présente dans la migration, avec RLS propriétaire strict ; toute modification passe par une nouvelle migration versionnée.
- [x] Créer `src/features/projects/` et `src/app/api/projects/` : GET/POST collection, GET/PATCH/DELETE item.
- [x] Valider le JSON Fabric côté serveur (version, type, dimensions, nombre d'objets, propriétés autorisées, sources d'images).
- [x] Stocker les ressources dans le bucket privé `projects`, jamais en `blob:` persistant.
- [x] Générer et stocker une miniature dans `thumbnails`.
- [x] Implémenter la restauration d'un projet depuis son JSON.
- [x] Remplacer les placeholders de `/dashboard` et `/my-creations` par des données réelles.
- [x] Gérer suppression du projet et de ses ressources autorisées.

### Critères de sortie

- Un utilisateur ne voit et ne modifie que ses projets.
- Un projet sauvegardé puis rechargé conserve son apparence.
- Les ressources privées ne sont pas accessibles publiquement.
- Tests d'intégration : cycle création → sauvegarde → restauration → suppression.
- Test RLS : deux utilisateurs, aucun croisement de données.

**Livrable** : `docs/PHASE-4.md` + gestion complète des projets.

Résultats observés : `npm test` 23/23, `npx tsc --noEmit`, `npm run lint` et `npm run build` réussis ; migration appliquée en local ; intégration HTTP validée avec deux comptes (401 anonyme, création, lecture, liste, assets privés, PATCH/restauration, interdictions inter-comptes, suppression et nettoyage) et pages protégées vérifiées. Détails et limites dans `docs/PHASE-4.md`.

---

## Phase 5 — Bibliothèque ✅ terminé

**Objectif** : découverte publique des catégories, modèles et créations.

### Tâches

- [x] Vérifier/adapter `categories` et `templates` déjà présents dans la migration, avec RLS lecture publique des actifs seulement ; aucune migration nécessaire.
- [x] Confirmer les catégories réelles déjà seedées ; aucun modèle fictif inséré.
- [x] Prévoir l'administration des modèles (phase 7 pour l'UI admin).
- [x] Développer `/memes`, `/stickers`, `/explore` avec données réelles.
- [x] Ajouter recherche, filtres par catégorie/type et tri.
- [x] Ajouter pagination pour `GET /api/creations`.
- [x] Créer les pages de détail `/meme/[slug]` et `/sticker/[slug]`.
- [x] Créer `src/components/library/` et `src/features/library/`.
- [x] Remplacer les états vides des pages publiques par des états explicites.

### Critères de sortie

- Aucune création publiée n'apparaît avant la Phase 6 ; les pages affichent un état vide honnête.
- Les modèles inactifs ne sont pas visibles.
- Les filtres et la pagination fonctionnent avec des données réelles.
- Tests d'intégration : listage public, filtrage, pagination, exclusion des éléments inactifs.

**Livrable** : `docs/PHASE-5.md` + bibliothèque publique fonctionnelle.

Résultats observés : `npm test` 28/28, `npx tsc --noEmit`, `npm run lint` et `npm run build` réussis ; API publique et pages vérifiées en HTTP avec des fixtures locales temporaires supprimées ensuite. Aucune création ni aucun modèle fictif n'est conservé. Détails et limites dans `docs/PHASE-5.md`.

---

## Phase 6 — Publication et partage ✅ terminé

**Objectif** : cycle complet création → validation → publication → partage → téléchargement.

### Tâches

- [x] Installer Sharp et créer `src/lib/image/` et `src/lib/storage/`.
- [x] Créer `POST /api/uploads` et `DELETE /api/uploads/[id]`.
- [x] Valider signature binaire, format, taille, dimensions et nom de fichier généré côté serveur.
- [x] Créer `POST /api/creations`, `GET/PATCH/DELETE /api/creations/[id]`.
- [x] Appliquer le workflow de publication : export navigateur → upload → validation → insertion `published` → visibilité.
- [x] Nettoyer les fichiers orphelins en cas d'échec.
- [x] Créer `/share/[id]` et les métadonnées SEO : titre, description, Open Graph, canonique, type.
- [x] Implémenter copie de lien, Web Share API, WhatsApp, Facebook, X et fallback téléchargement.
- [x] Créer `POST /api/creations/[id]/download` avec clé d'idempotence.
- [x] Comptage serveur uniquement via triggers/fonctions sécurisées.
- [x] Ne jamais prétendre de partage direct vers Instagram ou plateforme sans API.

### Critères de sortie

- La publication n'est visible qu'après succès de tous les contrôles.
- Un fichier invalide n'est jamais stocké définitivement.
- Les compteurs ne sont pas modifiables par le client.
- Le téléchargement fonctionne pour un utilisateur anonyme.
- Tests E2E : publier, consulter la page publique, partager, télécharger.
- Test de sécurité : fichier falsifié, JSON hostile, URL externe non autorisée.

**Livrable** : `docs/PHASE-6.md` + cycle complet de création et partage.

Résultats observés : `npm test` 37/37, `npx tsc --noEmit`, `npm run lint` et `npm run build` réussis ; migration `20261128020000` appliquée en local ; publication UI et API, page de partage SEO, actions de partage, téléchargement anonyme idempotent, sécurité binaire/JSON/Storage et nettoyage des orphelins vérifiés. Aucune fixture ni création fictive n'est conservée. Détails et limites dans `docs/PHASE-6.md`.

---

## Phase 7 — Interactions et administration ✅ terminé

**Objectif** : rendre l'application interactive et administrable sans contourner RLS.

### Tâches

- [x] Vérifier/adapter `likes`, `favorites`, `reports` et `moderation_logs` déjà présents dans la migration ; nouvelle migration versionnée si changement.
- [x] Implémenter `POST/DELETE /api/creations/[id]/like`, `POST/DELETE .../favorite`, `GET /api/favorites`.
- [x] Implémenter `POST /api/reports`.
- [x] Implémenter `GET /api/admin/reports` et `PATCH /api/admin/reports/[id]`.
- [x] Remplacer `/favorites` et `/admin` par des interfaces réelles.
- [x] Administration : masquer une création, retirer un contenu interdit, consulter les signalements.
- [x] Conserver un log de modération pour chaque action admin.
- [x] Ne pas supprimer automatiquement un contenu sur simple signalement non vérifié.
- [x] Vérification explicite de `requireAdmin()` dans chaque route admin.

Résultats observés : `npm test` 42/42, `npx tsc --noEmit`, `npm run lint`, `npm run build` et `npx supabase db reset` réussis ; migration `20261128030000` appliquée en local ; like/unlike, idempotence, isolation des favoris, signalement, décision admin, modération, logs et refus RLS vérifiés en local. Aucune suite E2E persistée ni projet hébergé testé. Détails et limites dans `docs/PHASE-7.md`.

### Critères de sortie

- Un like/favori est unique par utilisateur et création.
- Un utilisateur ne lit que ses favoris.
- Un non-admin ne peut ni lire les signalements ni modifier un statut.
- Les actions admin sont journalisées.
- Tests d'intégration : like, unlike, favorite, report, traitement admin, logs.
- Test RLS : tentative d'élévation de rôle et accès admin refusés.

**Livrable** : `docs/PHASE-7.md` + application administrable et sécurisée.

---

## Phase 8 — Finalisation ✅ terminé (local, Preview et production)

**Objectif** : MVP validé en local et sur l'hébergé, sans prétendre à des tests non exécutés.

### Tâches

- [x] Tests unitaires : validation projets, validation fichiers, permissions, dimensions, export.
- [x] Tests d'intégration : auth, projets, upload, publication, likes, favoris, signalements, RLS.
- [x] Tests E2E obligatoires (11 scénarios ci-dessous, 11/11 réussis en Chromium).
- [x] Tester sur plusieurs navigateurs et tailles d'écran : desktop, tablette, mobile.
- [x] Audit des images et des bundles : miniatures Sharp déjà bornées en Phase 6, `.next/static` analysé après build (28 fichiers, aucun secret).
- [x] SEO global, métadonnées par création, sitemap et robots si utile.
- [x] Accessibilité et messages d'erreur compréhensibles (contrôle automatisé de base).
- [x] Audit sécurité final : secrets, RLS, uploads, rate limiting (écart documenté), erreurs.
- [x] Vérification des performances et des états de chargement (build, cache du sitemap, E2E sans `pageerror`).
- [x] Documentation de déploiement Vercel + Supabase.
- [x] Rapport final avec matrice des tests réussis/échoués.

L'audit de limitation de fréquence a conclu à un écart applicatif, comblé côté
plateforme : une règle WAF Vercel publique limite les POST de publication, upload
et signalement à 30 requêtes / 60 s / IP. Le dépassement de seuil n'a pas été testé
sur l'hébergé ; voir `docs/PHASE-8.md` et `docs/DEPLOYMENT.md` §8.

### Scénarios E2E obligatoires

Les 11 scénarios sont persistés dans `tests/e2e/flow.spec.ts` et exécutés en série
dans le projet Playwright `flow-chromium` : 11/11 réussis lors de la dernière exécution.

1. Inscription et connexion.
2. Accès au Meme Maker.
3. Création d'un meme.
4. Sauvegarde.
5. Rechargement du projet.
6. Exportation.
7. Publication.
8. Consultation de la page publique.
9. Téléchargement par un autre utilisateur.
10. Signalement.
11. Intervention administrative.

### Critères de sortie

Tous les critères de validation finale du cahier des charges (§20) sont observés
en local, sur Preview et sur la production hébergée.

Résultats observés : `npm test` 42/42, `npm run e2e` 31/31 en local, 31/31 sur la
Preview et 31/31 deux fois sur la production (11 flow, 5 sécurité/API, 15 smoke
sur Chromium/Firefox/WebKit), `npx tsc --noEmit`, `npm run lint` et `npm run build`
réussis ; `npx supabase db reset` applique les cinq migrations en local et
`npx supabase db push --remote --yes` sur l'hébergé. Une migration corrigée en
Phase 8 rend le trigger du compteur de likes `SECURITY DEFINER`, un correctif du
proxy renvoie un vrai `404` avant le rendu sous Cache Components et un fallback
de `/login` non interactif supprime la course avec le formulaire streamé.
Détails, échecs corrigés et limites dans `docs/PHASE-8.md`.

**Livrable** : `docs/PHASE-8.md` + `docs/DEPLOYMENT.md` + MVP validé et déployé en
production ; contrôles non exécutés explicitement documentés.

---

## Phase 9 — Refonte UI complète ✅ terminé (local et production)

**Objectif** : reprendre toute l’interface avec `C:\Users\DELL\Downloads\UI_SPEC.md` comme référence visuelle unique, sur le périmètre P0 + P1 + P2 validé par l’utilisateur. La Phase 8 n’est pas rouverte : ses tests et son déploiement restent acquis. Les arbitrages sont consignés dans `DECISIONS.md`.

### Lots

- [x] **UI-0 — Fondations** : `src/styles/tokens.css`, `@theme` Tailwind, Inter via `next/font`, `src/config/messages.fr.ts`, `useBreakpoint`, primitives Radix dans `src/components/ui/`. ✅ local (tsc/lint/test 44/44/build/E2E 31/31).
- [x] **UI-1 — Coquille bureau** : grille 72/360, barre supérieure 56, rail à sept onglets, panneau repliable, espace de travail, barre du bas 44, zoom et panoramique. ✅ local (tsc/lint/test 44/44/build/E2E 31/31).
- [x] **UI-2 — Canvas et sélection** : poignées Fabric, guides magnétiques, barre contextuelle, mini-barre, popovers couleur/police/espacement/effets/position/transparence. ✅ local (tsc/lint/test 44/44/build/E2E 31/31).
- [x] **UI-3 — Panneaux** : Modèles, Éléments, Texte (12 styles de meme), Importer, Arrière-plan, Outils, Projets, Redimensionner, Télécharger. ✅ local (tsc/lint/test 46/46/build/E2E 31/31).
- [x] **UI-4 — Mobile et tablette** : barre d’outils à trois états, feuilles du bas, gestes, édition de texte au clavier, tablette et paysage compact. ✅ local (tsc/lint/test 46/46/build/E2E 31/31).
- [x] **UI-5 — Pages** : `/`, `/modeles`, `/modeles/[slug]`, `/editeur`, « Créer un design », états et messages ; alias historiques conservés. ✅ local (tsc/lint/test 52/52/build/E2E 31/31 : flow 11/11 relancé après correctif SaveDialog, security 5/5 + smoke 15/15 verts sur le run complet précédent).
- [x] **UI-6 — Accessibilité, performance, QA visuelle** : `axe-core`, raccourcis, viewports obligatoires, captures Playwright, budget d’interaction. ✅ local (tsc/lint/test 52/52/build OK, E2E 71/71 : flow 11/11, security 5/5, smoke 15/15, a11y 12/12, responsive 15/15, interaction 6/6, visual 7/7).
- [x] **Itération 5 — conformité stricte à `UI_SPEC.md`** : canvas réel et page blanche (§9), barre supérieure 56 / contextuelle 48 / inférieure 44 (§6, §11.1) sans doublons, éléments hors spec retirés et autosave locale (§28.2/§19.5), panneau latéral à côté du rail (§8), route `/editeur?format=meme-carre` (§24.3) et nom unique via `src/config/site.ts`. ✅ local (test 52/52, tsc/lint/build OK, E2E **71/71** contre le build de production : flow 11/11, security 5/5, smoke 15/15, a11y 12/12, responsive 15/15, interaction 6/6, visual 7/7 ; budgets 16,5 ms et 1 044–1 180 ms).
- [x] **Déploiement production du 2026-12-03** : PR #1 `dev → main` mergée (`main` = `e20d541`), production Vercel `dpl_B5phNPgjcVGb34HcfXnZD56wb9XR` (`Ready` 35 s, alias `https://sticker-meme-studio.vercel.app`) ; contrôles HTTP verts (200 `/`, `/modeles`, `/login` ; 307 `/editeur` ; 404 slug absent). E2E distants non rejoués après merge (réseau Vercel instable).

### Règles spécifiques à la phase

- Routes canoniques : `/modeles`, `/modeles/[slug]`, `/editeur`. Alias fonctionnels : `/memes`, `/stickers`, `/explore`, `/meme/[slug]`, `/sticker/[slug]`, `/editor/meme`, `/editor/sticker`.
- `/editeur` doit lire `searchParams` dans un Client Component placé derrière `<Suspense>` ; le fallback reste non interactif.
- `/editeur` est ajouté aux préfixes protégés et à `robots.ts` ; `/modeles/[slug]` reçoit la même vérification d’existence dans le proxy que `/meme/[slug]`.
- Les sélecteurs E2E historiques restent prioritaires jusqu'aux lots UI-5/UI-6, où ils seront alignés sur `UI_SPEC.md` (décision corrigée dans `DECISIONS.md`) ; les textes viennent exclusivement de `src/config/messages.fr.ts`.
- Aucune promotion en production sans accord explicite ; une Preview doit être validée avant toute promotion. Exception itération 5 (2026-12-03) : accord explicite de l’utilisateur pour un merge direct `dev → main` ; la validation 71/71 a été faite contre un build de production local (`next start`), sans Preview Vercel dédiée.

### Critères de sortie

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` et `npm run e2e` verts.
- Aucun défilement horizontal de 320 à 2560 px, cibles tactiles ≥ 44 px, aucun `pageerror`.
- Rapport court dans `docs/UI-REFONTE.md` à chaque lot, avec les commandes réellement exécutées.

---

## Critères de validation finale (§20)

Les points ci-dessous ont été vérifiés en local au cours des phases 1 à 8, puis
rejoués sur une Preview hébergée et sur la production.

- [x] Comptes fonctionnels.
- [x] Éditeurs fonctionnels.
- [x] Projets sauvegardés et restaurés.
- [x] Exports corrects.
- [x] Stickers avec transparence conservée.
- [x] Créations publiées immédiatement.
- [x] Pages publiques fonctionnelles.
- [x] Téléchargement fonctionnel.
- [x] Partage fonctionnel avec les solutions disponibles.
- [x] Bibliothèque opérationnelle.
- [x] Likes et favoris fonctionnels.
- [x] Signalements fonctionnels.
- [x] Administration opérationnelle.
- [x] RLS testée.
- [x] Routes privées protégées.
- [x] Site responsive.
- [x] Tests critiques passés.
- [x] Déploiement documenté.

Preuve détaillée et limites dans `docs/PHASE-8.md` (matrice des critères §20).

## Décisions à valider avant de les prendre

- Liaison d'un projet Supabase hébergé : décision prise le 2026-11-29, `gafixstkyhkbfqbspudc` lié et 5 migrations appliquées ; le Gate G1 reste validé en local et la checklist hébergée a été rejouée sur l'alias de production.
- Attribution du premier compte admin : procédure manuelle côté serveur/SQL, jamais via l'inscription ; `diakhatep783@gmail.com` créé puis promu le 2026-11-29.
- Activation de Google OAuth : demandée le 2026-11-29 après la Phase 8, puis mise en attente par l'utilisateur le même jour. Le code du bouton et du callback PKCE est livré sur `dev` ; l'activation du provider Supabase et le test du flux réel sont reportés (`docs/DEPLOYMENT.md` §3).
- Stratégie de limitation de fréquence : **Vercel WAF retenu et publié le 2026-11-29** (30 req/60 s/IP sur les POST de publication, upload et signalement) ; aucune limitation applicative ajoutée (`docs/DEPLOYMENT.md` §8).
- Aucune nouvelle dépendance sans examen des versions et des raisons documentées dans le rapport de phase : `@playwright/test` `1.65.1` ajouté en Phase 8 pour les 11 scénarios E2E persistés ; aucune dépendance d'exécution ajoutée.

## Commandes de vérification récurrentes

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Commandes Supabase dès qu'un environnement est disponible :

```bash
# Projet hébergé lié (CLI Supabase 3.4.x) : --remote est obligatoire
npx supabase link --project-ref <ref>
npx supabase db push --remote
npx supabase migration list --remote

# Environnement local (Docker requis)
npx supabase start
npx supabase db reset
```

Sans `--remote`, `db push` cible la base locale avec le CLI `3.4.x`.

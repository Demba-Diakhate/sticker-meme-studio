# Décisions — Refonte UI complète (Phase 9)

> Référence visuelle unique : `C:\Users\DELL\Downloads\UI_SPEC.md`.
> `AGENT_BRIEF.md` reste la référence pour la stack, le SEO, le légal, les tests et la livraison.
> Dernière mise à jour : 2026-11-30 — branche `dev`.

## 1. Arbitrages de périmètre validés par l’utilisateur

| Sujet | Décision |
| --- | --- |
| Périmètre | **P0 + P1 + P2** retenus : toute la spécification, y compris packs ZIP/multipage, thème sombre manuel, Web Share, aperçu conversation, filtres et effets avancés. |
| Routes | `/modeles`, `/modeles/[slug]` et `/editeur` deviennent les routes canoniques. `/memes`, `/stickers`, `/explore`, `/meme/[slug]`, `/sticker/[slug]`, `/editor/meme` et `/editor/sticker` restent des alias fonctionnels. |
| Données | Supabase Auth/RLS/API reste la source de vérité. IndexedDB sert uniquement de cache local et de préférences. Aucun mode « sans compte » fictif n’est introduit : les textes de la spec concernant les projets locaux sont adaptés aux projets privés réels. |
| E2E | Les sélecteurs sont alignés sur `UI_SPEC.md` (section 26). Cette décision remplace la règle historique qui imposait de préserver `Meme Maker`, `Zone de dessin`, `Exporter`, etc. |
| Roadmap | Une seule Phase 9 `🟡 EN COURS` est ouverte. La Phase 8 n’est pas rouverte. |
| Production | Aucune promotion sans demande explicite. La production reste sur `dpl_8fwc5xixF7MCTYmxWNkqHq2MgzV7` (itération 1 de la refonte). |

## 2. Dépendances ajoutées

Toutes les versions sont vérifiées sur le registre public le 2026-11-30 ; aucune n’est dépréciée.

| Paquet | Licence | Maintenance | Usage retenu |
| --- | --- | --- | --- |
| `@radix-ui/react-*` | MIT | Active (dernières publications octobre 2026) | Popover, DropdownMenu, Tooltip, Dialog, Tabs, Slider, Switch, ScrollArea, Select. |
| `zustand` | MIT (`5.1.0`) | Active | Store UI hors rendering (`mode`, onglet, panneau, sélection résumée, zoom, états de transformation). |
| `idb-keyval` | Apache-2.0 (`6.3.0`) | Actif | Cache local des vignettes et des fichiers importés, préférences hors `localStorage` quand disponible. Attribution conservée dans `package.json` et ce document. |
| `fflate` | MIT (`0.8.3`) | Actif | Génération des ZIP de packs de stickers, à la place de `jszip` (licence duale `(MIT OU GPL-3.0-or-later)` etbundle plus lourd). |
| `lucide-react` | **ISC** (pas MIT) | Très active | Icônes ; version installée initialement `1.82.0`. |

`vaul` n’est pas retenu : sa licence est MIT mais sa maintenance a ralenti (dernière publication 1.1.2 en décembre 2024). Les feuilles du bas sont implémentées avec Radix Dialog + gestes locaux, conformément à la section 16 de la spec, avec `aria-modal="false"` pour les feuilles non modales.

## 3. Polices

La liste de la section 12.2 contient 19 familles. Vérification dans le dépôt officiel `google/fonts` :

- **SIL Open Font License 1.1** : Anton, Bebas Neue, Oswald, Bangers, Pacifico, Lobster, Inter, Poppins, Montserrat, Roboto Condensed, Nunito, Caveat, Patrick Hand, Shadows Into Light, Playfair Display, DM Serif Display, Space Mono.
- **Apache License 2.0** : **Luckiest Guy** et **Permanent Marker**. L’affirmation « Toutes en licence ouverte (OFL) » de la spec est donc inexacte pour ces deux familles.
- **DM Serif Display** conserve un *Reserved Font Name* « Source » dans son OFL.

Choix : `next/font/google` avec `subsets: ['latin', 'latin-ext']`, `display: 'swap'` et `preload: false`. Seule Inter est chargée globalement dans le layout racine ; les autres familles sont chargées à la demande via `document.fonts.load()` au moment où une ligne ou un style devient visible, puis le canvas est redessiné. Les textes de licence sont conservés dans `docs/licenses/`.

## 4. Contraintes officielles des plateformes

Vérifiées le 2026-11-30 dans les documentations officielles ; elles priment sur le tableau de la section 24.1 de la spec.

| Plateforme | Format | Dimensions | Poids | Source |
| --- | --- | --- | --- | --- |
| WhatsApp (paquets consommateurs) | WebP, transparent | **512 × 512**, icône 96 × 96 | statique ≤ 100 Ko, animé ≤ 500 Ko | `https://faq.whatsapp.com/4148445205479237`, `https://faq.whatsapp.com/1056840314992666?locale=fr_FR`, `https://github.com/WhatsApp/stickers/blob/main/Android/README.md` |
| WhatsApp Cloud API | WebP (`image/webp`) | 512 × 512 côté consommateur | 100 Ko statique / 500 Ko animé | `https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/sticker-messages` |
| Telegram statique | PNG ou WebP | un côté exactement **512 px**, l’autre ≤ 512 | ≤ 512 Ko | `https://core.telegram.org/import-stickers`, `https://core.telegram.org/stickers` |
| Telegram animé | TGS ou WEBM-VP9, pas WebP animé | 512 × 512 ; emoji 100 × 100 | TGS ≤ 64 Ko, WEBM ≤ 256 Ko | idem |
| Discord | JPEG, PNG, GIF, WebP ; AVIF via API | **128 × 128** | ≤ 256 KiB | `https://docs.discord.com/developers/resources/emoji`, `https://support.discord.com/hc/en-us/articles/360036479811-How-to-Add-Custom-Emojis-on-Discord` |

Presets retenus dans l’éditeur :

- `sticker-whatsapp` : travail 512 × 512, export WebP 512 × 512, cible ≤ 100 Ko.
- `sticker-telegram` : travail 512 × 512, export WebP avec un côté à 512 px, cible ≤ 512 Ko.
- `emote-discord` : travail 512 × 512, **export PNG 128 × 128**, cible ≤ 256 KiB.
- Les animations restent hors MVP : aucun preset animé n’est proposé.

## 5. Comportements par défaut

- Filigrane activé par défaut sur les exports génériques, jamais sur les presets sticker.
- Le canvas interne garde ses dimensions réelles ; `displayScale` ne modifie que l’affichage CSS et l’export reste conforme aux sections 15 et 24.
- Les noms de projets et les titres restent plafonnés à 80 caractères.
- La sauvegarde automatique est limitée à une fois par seconde, après la fin de l'action. Tant qu'elle n'a pas eu lieu, la barre supérieure affiche « Prêt à enregistrer », jamais « Enregistré sur cet appareil ».
- En UI-1, les actions `Enregistrer`, `Exporter` et `Publier` restent dans la barre d'actions historique pour éviter les doublons de sélecteurs ; les libellés spec « Partager » / « Télécharger » et les raccourcis clavier globaux sont alignés aux lots UI-5/UI-6.
- En UI-2, seules des polices système sûres sont proposées (`SELECTION_FONT_FAMILIES`) : aucune police OFL auto-hébergée, aucun regroupement d'objets et aucune suppression d'arrière-plan par IA n'est introduite.
- En UI-2, les poignées Fabric sont configurées sur chaque instance et sur la sélection active, jamais sur `FabricObject.prototype` : Fabric 7.4.0 crée les contrôles par objet, et une configuration globale empêchait l'initialisation du canvas (`reading 'tl'`).
- En UI-2, les guides magnétiques utilisent un seuil de 6 px souris / 10 px tactile et sont désactivés avec Ctrl/⌘ ; la mini-barre est masquée par CSS pendant les transformations afin d'éviter un `setState` synchrone dans un effet.
- En UI-2, la pipette du sélecteur de couleur est rendue en permanence pour éviter une divergence d'hydratation SSR/client ; un clic sans API `EyeDropper` est un no-op.
- Aucune donnée fictive : les modèles affichés viennent de la table `templates` active et les stickers de `content/stickers.json`, avec licence et source renseignées.

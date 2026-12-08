# Rapport d'audit UI

- Site testé : http://localhost:3000
- Date : 2026-12-08T12:43:29.278Z
- **Réussis : 91 · Échecs : 5 · Total : 96**

## ❌ Échecs (5)

### Pages de contenu — bureau (1440×900)
- **[UI_SPEC 22] galerie : ≥ 30 modèles, colonnes, images avec alt et dimensions**
  - Error: nombre de modèles affichés (0) ≥ 30 expect(received).toBeGreaterThanOrEqual(expected) Expected: >= 30
  - Error: colonnes de la maçonnerie (attendu 5, mesuré 0) expect(received).toBe(expected) // Object.is equality Expected: 5
- **[UI_SPEC 23] détail d'un modèle : bouton principal, barre collante mobile**
  - Test timeout of 60000ms exceeded.
  - Error: locator.getAttribute: Test timeout of 60000ms exceeded. Call log:   - waiting for getByTestId('template-card').first()

### Pages de contenu — mobile (390×844)
- **[UI_SPEC 22] galerie : ≥ 30 modèles, colonnes, images avec alt et dimensions**
  - Error: nombre de modèles affichés (0) ≥ 30 expect(received).toBeGreaterThanOrEqual(expected) Expected: >= 30
  - Error: colonnes de la maçonnerie (attendu 2, mesuré 0) expect(received).toBe(expected) // Object.is equality Expected: 2
- **[UI_SPEC 23] détail d'un modèle : bouton principal, barre collante mobile**
  - Test timeout of 60000ms exceeded.
  - Error: locator.getAttribute: Test timeout of 60000ms exceeded. Call log:   - waiting for getByTestId('template-card').first()

### Routes, SEO et pages légales
- **[UI_SPEC brief 9] titres ≤ 60, descriptions ≤ 155 et uniques sur 5 modèles**
  - Error: liens de détail trouvés dans /modeles expect(received).toBeGreaterThan(expected) Expected: > 0

## ✅ Réussis (91)
- Viewport 320x568 (mobile) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 320x568 (mobile) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 320x568 (mobile) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 320x568 (mobile) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 360x740 (mobile) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 360x740 (mobile) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 360x740 (mobile) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 360x740 (mobile) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 390x844 (mobile) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 390x844 (mobile) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 390x844 (mobile) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 390x844 (mobile) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 412x915 (mobile) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 412x915 (mobile) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 412x915 (mobile) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 412x915 (mobile) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 430x932 (mobile) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 430x932 (mobile) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 430x932 (mobile) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 430x932 (mobile) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 768x1024 (tablet) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 768x1024 (tablet) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 768x1024 (tablet) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 768x1024 (tablet) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 820x1180 (tablet) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 820x1180 (tablet) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 820x1180 (tablet) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 820x1180 (tablet) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 1024x768 (desktop) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 1024x768 (desktop) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 1024x768 (desktop) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 1280x800 (desktop) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 1280x800 (desktop) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 1280x800 (desktop) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 1440x900 (desktop) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 1440x900 (desktop) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 1440x900 (desktop) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 1920x1080 (desktop) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 1920x1080 (desktop) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 1920x1080 (desktop) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 2560x1440 (desktop) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 2560x1440 (desktop) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 2560x1440 (desktop) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 844x390 (landscape) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 844x390 (landscape) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 844x390 (landscape) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 844x390 (landscape) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Viewport 667x375 (landscape) — [UI_SPEC 3] aucun défilement horizontal (accueil, galerie, éditeur)
- Viewport 667x375 (landscape) — [UI_SPEC 5-7, 16, 18, 19] dimensions des régions de l'éditeur
- Viewport 667x375 (landscape) — [UI_SPEC 9.2] page entièrement visible, ajustée, avec les marges attendues
- Viewport 667x375 (landscape) — [UI_SPEC 4] cibles tactiles ≥ 44×44
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 25] chargement sans erreur, canvas prêt, page 1080×1080 blanche _(temps-de-chargement-ms: 255)_
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 7-8] rail : 7 onglets, libellés, panneaux et champs de recherche
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 8.0] repli et dépli du panneau, recadrage de la page
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 8.3] panneau Texte : bouton, 12 styles de meme
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 8.3, 11.2, 11.3] ajout de texte : sélection, barre contextuelle, mini-barre
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 11.2] taille du texte : + / − suivent la liste de valeurs
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 10.2] déplacement, Alt+glisser, flèches
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 13.2] raccourcis clavier et historique
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 9.2] zoom : molette, paliers, ajuster, 100 %, plage 10–800 %
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 12.1] sélecteur de couleur : palette exacte de 48 couleurs
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 12.2] sélecteur de police : familles requises
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 15] popover de téléchargement : contenu et export PNG 1080×1080
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 15, 24.1] sticker WhatsApp : WebP 512×512, transparent, ≤ 100 Ko
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 15, 24.1] sticker Telegram : WebP, un côté = 512, ≤ 512 Ko
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 28.2, brief F8] sauvegarde automatique : le projet survit au rechargement
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 8.4, brief F4] import : fichier invalide, trop lourd, valide
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 2, 10] confidentialité : aucune requête externe, aucun envoi d'image
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 4, brief 2] hors périmètre : aucun compte, aucune publication
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 27] parcours clavier : atteindre « Télécharger » et l'ouvrir
- Éditeur — fonctionnel (bureau 1440×900) — [UI_SPEC 27] axe-core : aucune violation sérieuse ou critique (éditeur)
- Éditeur — mobile (390×844) — [UI_SPEC 16.2] barre supérieure : retour, annuler, rétablir, télécharger
- Éditeur — mobile (390×844) — [UI_SPEC 16.4 A] barre d'outils : 7 outils à l'état A
- Éditeur — mobile (390×844) — [UI_SPEC 16.5] feuille du bas : 45 dvh, 88 dvh, fermeture par glissement
- Éditeur — mobile (390×844) — [UI_SPEC 16.4 B] objet texte sélectionné : outils contextuels
- Éditeur — mobile (390×844) — [UI_SPEC 16.3, 17] poignées agrandies : zone de prise ≥ 44
- Éditeur — mobile (390×844) — [UI_SPEC 17] pincer sur le vide : zoom de la vue
- Éditeur — mobile (390×844) — [UI_SPEC 17] pincer dans l'objet sélectionné : met l'objet à l'échelle, pas la vue
- Éditeur — mobile (390×844) — [UI_SPEC 17] appui long sur un objet : menu contextuel
- Éditeur — mobile (390×844) — [UI_SPEC 16.6] double toucher sur un texte : barre d'édition au-dessus du clavier
- Éditeur — mobile (390×844) — [UI_SPEC 27] axe-core mobile : aucune violation sérieuse ou critique
- Pages de contenu — bureau (1440×900) — [UI_SPEC 21] accueil : titre, recherche, 8 formats, sections, FAQ, en-tête collant
- Pages de contenu — mobile (390×844) — [UI_SPEC 21] accueil : titre, recherche, 8 formats, sections, FAQ, en-tête collant
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /mentions-legales répond 200
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /confidentialite répond 200
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /signaler répond 200
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /a-propos répond 200
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /stickers répond 200
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /sitemap.xml répond 200
- Routes, SEO et pages légales — [UI_SPEC 1-brief 9] la route /robots.txt répond 200
- Routes, SEO et pages légales — [UI_SPEC 27] axe-core : accueil et galerie

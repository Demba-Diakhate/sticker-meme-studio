/**
 * Source unique des textes de l'interface (UI_SPEC.md §26).
 * Aucune chaîne visible n'est dupliquée dans les composants.
 */
export const messages = {
  // Navigation et barre supérieure
  'nav.templates': 'Modèles',
  'nav.elements': 'Éléments',
  'nav.text': 'Texte',
  'nav.uploads': 'Importer',
  'nav.background': 'Arrière-plan',
  'nav.tools': 'Outils',
  'nav.projects': 'Projets',
  'nav.layers': 'Calques',
  'nav.history': 'Historique',
  'nav.signOut': 'Déconnexion',
  'top.file': 'Fichier',
  'top.resize': 'Redimensionner',
  'top.undo': 'Annuler',
  'top.redo': 'Rétablir',
  'top.share': 'Partager',
  'top.download': 'Télécharger',
  'top.untitled': 'Design sans titre',
  'top.fit': 'Ajuster',
  'top.zoomIn': 'Zoom avant',
  'top.zoomOut': 'Zoom arrière',
  'top.shortcuts': 'Raccourcis clavier',
  'top.fullscreen': 'Plein écran',
  'top.exitFullscreen': 'Quitter le plein écran',
  'top.pages': 'Pages',
  'top.home': "Retour à l'accueil",
  'top.projectName': 'Nom du projet',
  'top.account': 'Compte et navigation',
  'top.collapsePanel': 'Replier le panneau',
  'top.expandPanel': 'Déplier le panneau',
  'file.new': 'Nouveau design…',
  'file.openRecent': 'Ouvrir un projet récent',
  'file.duplicate': 'Dupliquer ce projet',
  'file.import': 'Importer une image…',
  'file.download': 'Télécharger…',
  'file.appearance': 'Apparence',
  'file.report': 'Signaler un problème',
  'zoom.title': 'Zoom',
  'zoom.hundred': 'Zoom 100 %',
  'shortcuts.title': 'Raccourcis clavier',
  'shortcuts.undo': 'Annuler / rétablir',
  'shortcuts.zoom': 'Zoom avec la molette',
  'shortcuts.fit': 'Ajuster à l’écran',
  'shortcuts.delete': 'Supprimer la sélection',
  'shortcuts.pan': 'Panoramique avec Espace + glisser',
  'shortcuts.selectAll': 'Tout sélectionner — Ctrl/⌘ + A',
  'shortcuts.next': 'Objet suivant — Tab / Maj+Tab',
  'shortcuts.nudge': 'Déplacer d’1 px (Maj : 10 px) — flèches',
  'shortcuts.editText': 'Modifier le texte — Entrée',
  'shortcuts.deselect': 'Désélectionner — Échap',
  'shortcuts.textStyle': 'Gras / italique / souligné — Ctrl/⌘ + B / I / U',

  // Sauvegarde
  'save.saved': 'Enregistré sur cet appareil',
  'save.ready': 'Prêt à enregistrer',
  'save.saving': 'Enregistrement…',
  'save.failed': "Échec de l'enregistrement",

  // Recherche
  'search.templates': 'Rechercher des modèles',
  'search.elements': 'Rechercher des éléments',
  'search.text': 'Rechercher des polices et des styles',
  'search.projects': 'Rechercher dans vos projets',

  // Actions communes
  'common.showAll': 'Tout afficher',
  'common.retry': 'Réessayer',
  'common.cancel': 'Annuler',
  'common.done': 'Terminé',
  'common.close': 'Fermer',
  'common.delete': 'Supprimer',
  'common.duplicate': 'Dupliquer',
  'common.lock': 'Verrouiller',
  'common.unlock': 'Déverrouiller',
  'common.clear': 'Effacer',
  'common.more': 'Plus d’options',
  'common.loading': 'Chargement…',
  'common.back': 'Retour',
  'common.apply': 'Appliquer',
  'common.confirm': 'Confirmer',
  'common.save': 'Enregistrer',
  'common.undo': 'Annuler',
  'common.add': 'Ajouter',
  'common.edit': 'Modifier',
  'common.name': 'Nom',
  'common.value': 'Valeur',
  'common.width': 'Largeur',
  'common.height': 'Hauteur',
  'common.unit.px': 'px',

  // Mini-barre de sélection
  'selection.lock': 'Verrouiller la sélection',
  'selection.unlock': 'Déverrouiller la sélection',
  'selection.duplicate': 'Dupliquer la sélection',
  'selection.delete': 'Supprimer la sélection',
  'selection.more': 'Plus d’options pour la sélection',
  'selection.count': '{count} objets',

  // Texte
  'text.add': 'Ajouter une zone de texte',
  'text.placeholder': 'Votre texte',
  'text.defaultStyles': 'Styles de texte par défaut',
  'text.memeStyles': 'Styles de meme',
  'text.canvasLabel':
    'Zone de création. Tab pour parcourir les éléments, flèches pour les déplacer, Entrée pour modifier le texte.',
  'text.selected': 'Texte sélectionné',
  'text.empty': 'Aucun texte',

  // Import
  'upload.button': 'Importer des fichiers',
  'upload.hintLocal': 'Vos fichiers restent sur votre appareil.',
  'upload.hintPaste': 'Astuce : collez une image avec Ctrl+V.',
  'upload.drop': 'Déposez vos images ici',

  // Outils
  'tools.removeBg': "Supprimer l'arrière-plan",
  'tools.stickerOutline': 'Contour sticker',
  'tools.crop': 'Recadrer',
  'tools.flip': 'Retourner',
  'tools.replace': "Remplacer l'image",

  // Barre contextuelle et popovers (UI_SPEC.md §11-12)
  'context.font': 'Police',
  'context.fontSize': 'Taille',
  'context.color': 'Couleur',
  'context.bold': 'Gras',
  'context.italic': 'Italique',
  'context.underline': 'Souligné',
  'context.strikethrough': 'Barré',
  'context.align': 'Alignement',
  'context.alignLeft': 'Aligner à gauche',
  'context.alignCenterX': 'Centrer horizontalement',
  'context.alignRight': 'Aligner à droite',
  'context.alignTop': 'Aligner en haut',
  'context.alignCenterY': 'Centrer verticalement',
  'context.alignBottom': 'Aligner en bas',
  'context.spacing': 'Espacement',
  'context.letterSpacing': 'Lettres',
  'context.lineHeight': 'Interligne',
  'context.reset': 'Réinitialiser',
  'context.effects': 'Effets',
  'context.effect.none': 'Aucun',
  'context.effect.shadow': 'Ombre',
  'context.effect.outline': 'Contour',
  'context.position': 'Position',
  'context.organize': 'Organiser',
  'context.advanced': 'Avancé',
  'context.opacity': 'Transparence',
  'context.background': 'Couleur de fond',
  'context.transparent': 'Fond transparent',
  'context.flipH': 'Retourner horizontalement',
  'context.flipV': 'Retourner verticalement',
  'context.editImage': 'Modifier l’image',
  'context.stroke': 'Bordure',
  'context.x': 'X',
  'context.y': 'Y',
  'context.rotation': 'Rotation',
  'context.fontSearch': 'Rechercher une police',
  'context.eyedropper': 'Pipette',
  'context.customColor': 'Couleur personnalisée',
  'context.documentColors': 'Couleurs du document',
  'context.defaultColors': 'Couleurs par défaut',

  // Calques et alignement
  'layer.forward': 'Avancer',
  'layer.backward': 'Reculer',
  'layer.front': 'Tout devant',
  'layer.back': 'Tout derrière',
  'align.title': 'Aligner à la page',

  // Téléchargement
  'export.title': 'Télécharger',
  'export.copy': 'Copier l’image',
  'export.copied': 'Image copiée',
  'export.downloaded': 'Image téléchargée',
  'export.preparing': 'Préparation…',

  // États vides et création
  'empty.title': 'Commencez votre création',
  'empty.pickTemplate': 'Choisir un modèle',
  'empty.addText': 'Ajouter du texte',
  'empty.importImage': 'Importer une image',
  'create.title': 'Créer un design',
  'create.custom': 'Taille personnalisée',

  // Contenu public
  'report.link': 'Signaler ce contenu',
  'template.customize': 'Personnaliser ce modèle',
  'template.copyLink': 'Copier le lien',
  'template.similar': 'Modèles similaires',

  // Formats
  'format.square': 'Carré — 1080 × 1080',
  'format.portrait': 'Portrait — 1080 × 1350',
  'format.landscape': 'Paysage — 1280 × 720',
  'format.sticker': 'Sticker — 512 × 512',
  'format.short.square': 'Carré',
  'format.short.portrait': 'Portrait',
  'format.short.landscape': 'Paysage',
  'format.short.sticker': 'Sticker',
  'format.invalid': 'Entrez une valeur entre 50 et 4096',

  // Erreurs et confirmations (UI_SPEC.md §25)
  'error.editorLoad': "L'éditeur n'a pas pu se charger.",
  'error.invalidImage': "Ce fichier n'est pas une image valide (PNG, JPG, WebP ou GIF).",
  'error.fileTooLarge': 'Fichier trop lourd (10 Mo maximum).',
  'error.removeBgFailed': "La suppression de l'arrière-plan a échoué. Essayez avec une autre image.",
  'error.unsupported': 'Votre navigateur ne prend pas en charge cette fonction.',
  'error.offline': 'Vous êtes hors ligne. Les modèles peuvent ne pas se charger.',
  'error.storageFull':
    'Espace de stockage insuffisant. Téléchargez votre travail pour ne pas le perdre.',
  'error.projectNotFound': 'Projet introuvable',
  'confirm.deleteProject': 'Supprimer ce projet ?',
  'toast.elementDeleted': 'Élément supprimé. Annuler disponible',
  'resume.title': 'Reprendre votre travail ?',
  'resume.continue': 'Reprendre',
  'resume.new': 'Nouveau design',
} as const;

export type MessageKey = keyof typeof messages;

/** Remplace les jetons `{name}` d'un message, sans jamais toucher aux autres textes. */
export function message(
  key: MessageKey,
  values?: Record<string, string | number>
): string {
  const template: string = messages[key];
  if (!values) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (token, name: string) => {
    const value = values[name];
    return value === undefined ? token : String(value);
  });
}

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

  // Sauvegarde
  'save.saved': 'Enregistré sur cet appareil',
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

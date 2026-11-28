---
description: Mettre à jour la mémoire de continuité pour le prochain agent
---

Mets à jour `docs/AI_CONTEXT.md` et `docs/ROADMAP.md` pour qu'un autre agent puisse continuer sans perte d'information.

1. Observe l'état réel du dépôt (`git status --short`, `git branch --show-current`, `git log --oneline -5`) et le travail réalisé pendant la session.
2. Mets à jour la date, la branche, le dernier jalon et le tableau « État actuel » du contexte.
3. Résume ce qui est terminé, ce qui est en cours et ce qui est bloqué. Remplace « Prochaine action » par une seule action immédiatement exécutable.
4. Mets à jour les statuts et les cases de `docs/ROADMAP.md` : une seule phase peut être `🟡 EN COURS`; ne coche un gate que s'il est réellement franchi.
5. Consigne toute nouvelle décision dans « Décisions techniques » du contexte et tout nouveau fichier clé dans « Fichiers clés ».
6. Si une phase a été terminée, vérifie que `docs/PHASE-N.md` existe et reflète uniquement les tests réellement exécutés.
7. Si du code a changé, relance `npx tsc --noEmit`, `npm run lint` et `npm run build` ; n'écris aucun résultat non observé.
8. Committe sur `dev` sans push.

Reste factuel et concis. Ne crée jamais de données fictives ni de faux statuts « terminé ».

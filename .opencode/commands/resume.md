---
description: Reprendre le projet après un changement d'agent ou une nouvelle session
---

Reprends le projet Meme & Sticker Studio sans perdre le fil.

1. Lis `docs/AI_CONTEXT.md`, `docs/ROADMAP.md`, `README.md` et le rapport de la phase courante.
2. Vérifie l'état réel : `git status --short`, `git branch --show-current`, `git log --oneline -5`.
3. Identifie dans `docs/ROADMAP.md` la seule phase `🟡 EN COURS` et le gate bloquant éventuel.
4. Compare avec la section « État actuel » et la « Prochaine action » du contexte.
5. Signale toute divergence : fichiers non commités, branche inattendue, phase déjà avancée, gate franchi sans rapport ou test non relayé.
6. Résume en 5 lignes maximum : branche/commit, phase active, bloquants, prochaine action, vérifications à relancer.

Ne modifie aucun fichier pendant cette commande.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Continuité du projet

- Au démarrage d'une session, considérer `docs/AI_CONTEXT.md` comme la source de vérité opérationnelle et `docs/ROADMAP.md` comme la séquence unique des phases. Les deux sont chargés automatiquement via `opencode.jsonc`.
- Ne travailler que sur la phase marquée `🟡 EN COURS` dans la roadmap ; ne pas franchir un gate non validé ni ouvrir la phase suivante avec un rapport ou des tests manquants.
- Utiliser `/resume` pour reprendre le fil et `/handoff` pour mettre à jour la mémoire avant de terminer une session.
- Avant toute modification de code Next.js, lire le guide concerné dans `node_modules/next/dist/docs/` (voir le bloc managé ci-dessus).
- Ne pas modifier le bloc `BEGIN:nextjs-agent-rules` / `END:nextjs-agent-rules` : `next dev` le régénère.
- Travailler sur `dev`, ne jamais pusher directement sur `main`, et committer les changements avec la mise à jour du contexte.
- Vérifications minimales après changement : `npx tsc --noEmit`, `npm run lint`, `npm run build`.

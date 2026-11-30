import type { ReactNode } from 'react';

type EditorShellProps = {
  description: string;
  children: ReactNode;
};

/**
 * Coque pleine hauteur des éditeurs. La barre supérieure et la navigation sont
 * portées par l'éditeur lui-même (UI_SPEC.md §5) : la session reste un slot
 * serveur isolé dans une frontière Suspense.
 */
export function EditorShell({ description, children }: EditorShellProps) {
  return (
    <div className="editor-shell flex h-dvh min-h-0 flex-col overflow-hidden bg-app text-ink">
      <p className="sr-only">{description}</p>
      {children}
    </div>
  );
}

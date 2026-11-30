import { Suspense } from 'react';
import { EditorEntry } from '@/components/editor/EditorEntry';
import { EditorAccount } from '@/components/layout/EditorAccount';
import { EditorShell } from '@/components/layout/EditorShell';
import { messages } from '@/config/messages.fr.ts';

export const metadata = { title: 'Éditeur' };

function EditorLoading() {
  return (
    <div className="flex flex-1 items-center justify-center p-8 text-base text-muted">
      {messages['editor.loading']}
    </div>
  );
}

export default function EditeurPage() {
  return (
    <EditorShell description="Créez et personnalisez vos designs dans l’éditeur.">
      <Suspense fallback={<EditorLoading />}>
        <EditorEntry account={<EditorAccount activeHref="/dashboard" />} />
      </Suspense>
    </EditorShell>
  );
}

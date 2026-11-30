import { EditorLayout } from '@/components/editor/EditorLayout';
import { EditorAccount } from '@/components/layout/EditorAccount';
import { EditorShell } from '@/components/layout/EditorShell';

export const metadata = { title: 'Meme Maker' };

export default function MemeEditorPage() {
  return (
    <EditorShell description="Créez un meme sur un canvas unique, puis exportez-le ou sauvegardez le projet.">
      <EditorLayout
        mode="meme"
        title="Meme Maker"
        account={<EditorAccount activeHref="/editor/meme" />}
      />
    </EditorShell>
  );
}

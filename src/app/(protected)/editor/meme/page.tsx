import { EditorLayout } from '@/components/editor/EditorLayout';
import { EditorShell } from '@/components/layout/EditorShell';

export const metadata = { title: 'Meme Maker' };

export default function MemeEditorPage() {
  return (
    <EditorShell description="Créez un meme sur un canvas unique, puis exportez-le ou sauvegardez le projet.">
      <EditorLayout mode="meme" />
    </EditorShell>
  );
}

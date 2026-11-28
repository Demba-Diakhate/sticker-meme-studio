import { EditorLayout } from '@/components/editor/EditorLayout';
import { ProtectedPage } from '@/components/layout/ProtectedPage';

export const metadata = { title: 'Meme Maker' };

export default function MemeEditorPage() {
  return (
    <ProtectedPage
      title="Meme Maker"
      description="Créez un meme sur un canvas unique, puis exportez-le ou sauvegardez le projet."
    >
      <EditorLayout mode="meme" />
    </ProtectedPage>
  );
}

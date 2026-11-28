import { EditorLayout } from '@/components/editor/EditorLayout';
import { ProtectedPage } from '@/components/layout/ProtectedPage';

export const metadata = { title: 'Sticker Maker' };

export default function StickerEditorPage() {
  return (
    <ProtectedPage
      title="Sticker Maker"
      description="Créez un sticker sur fond transparent avec le même moteur graphique."
    >
      <EditorLayout mode="sticker" />
    </ProtectedPage>
  );
}

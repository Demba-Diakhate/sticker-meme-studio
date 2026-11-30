import { EditorLayout } from '@/components/editor/EditorLayout';
import { EditorAccount } from '@/components/layout/EditorAccount';
import { EditorShell } from '@/components/layout/EditorShell';

export const metadata = { title: 'Sticker Maker' };

export default function StickerEditorPage() {
  return (
    <EditorShell description="Créez un sticker sur fond transparent avec le même moteur graphique.">
      <EditorLayout
        mode="sticker"
        title="Sticker Maker"
        account={<EditorAccount activeHref="/editor/sticker" />}
      />
    </EditorShell>
  );
}

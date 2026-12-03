import { Suspense } from 'react';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { requireUser } from '@/features/auth/session';

async function SessionMenu({ activeHref }: { activeHref: string }) {
  const user = await requireUser();
  return <AccountMenu email={user.email ?? user.id} activeHref={activeHref} />;
}

/**
 * Slot serveur de la barre supérieure : la session reste dans une frontière
 * Suspense, sans rendre de formulaire interactif dans le fallback.
 */
export function EditorAccount({ activeHref }: { activeHref: string }) {
  return (
    <Suspense fallback={<span className="h-9 w-24 animate-pulse rounded-md bg-surface-hover" />}>
      <SessionMenu activeHref={activeHref} />
    </Suspense>
  );
}

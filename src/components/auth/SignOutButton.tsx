'use client';

import { signOut } from '@/features/auth/actions';
import { Button } from '@/components/ui/Button';

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost" className="px-3 py-2 text-sm">
        Déconnexion
      </Button>
    </form>
  );
}

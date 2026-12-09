'use client';

import { signOut } from '@/features/auth/actions';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost" className="px-3 py-2 text-sm">
        {messages['nav.signOut']}
      </Button>
    </form>
  );
}

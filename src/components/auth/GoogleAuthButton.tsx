'use client';

import { useFormStatus } from 'react-dom';
import { signInWithGoogle } from '@/features/auth/actions';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';

/** Bouton OAuth intégré au formulaire Auth existant : pas de formulaire imbriqué. */
export function GoogleAuthButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      formAction={signInWithGoogle}
      formNoValidate
      variant="secondary"
      fullWidth
      disabled={pending}
    >
      {pending ? messages['auth.googleRedirecting'] : messages['auth.google']}
    </Button>
  );
}

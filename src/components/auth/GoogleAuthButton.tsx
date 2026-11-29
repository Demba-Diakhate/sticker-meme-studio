'use client';

import { useFormStatus } from 'react-dom';
import { signInWithGoogle } from '@/features/auth/actions';
import { Button } from '@/components/ui/Button';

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
      {pending ? 'Redirection…' : 'Continuer avec Google'}
    </Button>
  );
}

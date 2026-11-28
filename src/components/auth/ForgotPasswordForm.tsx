'use client';

import { useActionState } from 'react';
import { requestPasswordReset } from '@/features/auth/actions';
import type { AuthState } from '@/types/auth';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';

const initialState: AuthState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initialState);

  return (
    <form action={action} className="space-y-5">
      <Field
        label="Adresse email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="vous@exemple.com"
        required
        error={state.fieldErrors?.email?.[0]}
      />

      {state.error ? (
        <p role="alert" className="rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {state.error}
        </p>
      ) : null}

      {state.success ? (
        <p role="status" className="rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {state.success}
        </p>
      ) : null}

      <Button type="submit" fullWidth disabled={pending}>
        {pending ? 'Envoi…' : 'Envoyer le lien'}
      </Button>
    </form>
  );
}

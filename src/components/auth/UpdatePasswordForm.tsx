'use client';

import { useActionState } from 'react';
import { updatePassword } from '@/features/auth/actions';
import type { AuthState } from '@/types/auth';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { messages } from '@/config/messages.fr.ts';

const initialState: AuthState = {};

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initialState);

  return (
    <form action={action} className="space-y-5">
      <Field
        label={messages['auth.newPassword']}
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder={messages['auth.passwordRulesPlaceholder']}
        required
        error={state.fieldErrors?.password?.[0]}
      />
      <Field
        label={messages['auth.confirmPassword']}
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder={messages['auth.passwordPlaceholder']}
        required
        error={state.fieldErrors?.confirmPassword?.[0]}
      />

      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}

      <Button type="submit" fullWidth disabled={pending} loading={pending}>
        {pending ? messages['auth.update.submitting'] : messages['auth.update.submit']}
      </Button>
    </form>
  );
}

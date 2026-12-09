'use client';

import { useActionState } from 'react';
import { requestPasswordReset } from '@/features/auth/actions';
import type { AuthState } from '@/types/auth';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { messages } from '@/config/messages.fr.ts';

const initialState: AuthState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initialState);

  return (
    <form action={action} className="space-y-5">
      <Field
        label={messages['auth.email']}
        name="email"
        type="email"
        autoComplete="email"
        placeholder={messages['auth.emailPlaceholder']}
        required
        error={state.fieldErrors?.email?.[0]}
      />

      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}

      {state.success ? <Alert variant="success">{state.success}</Alert> : null}

      <Button type="submit" fullWidth disabled={pending} loading={pending}>
        {pending ? messages['auth.forgot.submitting'] : messages['auth.forgot.submit']}
      </Button>
    </form>
  );
}

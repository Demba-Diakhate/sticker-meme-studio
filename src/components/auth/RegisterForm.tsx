'use client';

import { useActionState } from 'react';
import { signUp } from '@/features/auth/actions';
import type { AuthState } from '@/types/auth';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { messages } from '@/config/messages.fr.ts';
import { GoogleAuthButton } from './GoogleAuthButton';

const initialState: AuthState = {};

export function RegisterForm({ nextPath }: { nextPath?: string }) {
  const [state, action, pending] = useActionState(signUp, initialState);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={nextPath ?? '/dashboard'} />

      <Field
        label={messages['auth.displayName']}
        name="displayName"
        autoComplete="nickname"
        placeholder={messages['auth.displayNamePlaceholder']}
        required
        error={state.fieldErrors?.displayName?.[0]}
      />
      <Field
        label={messages['auth.email']}
        name="email"
        type="email"
        autoComplete="email"
        placeholder={messages['auth.emailPlaceholder']}
        required
        error={state.fieldErrors?.email?.[0]}
      />
      <Field
        label={messages['auth.password']}
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder={messages['auth.passwordRulesPlaceholder']}
        required
        error={state.fieldErrors?.password?.[0]}
      />

      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}

      {state.success ? <Alert variant="success">{state.success}</Alert> : null}

      <Button type="submit" fullWidth disabled={pending} loading={pending}>
        {pending ? messages['auth.register.submitting'] : messages['auth.register.submit']}
      </Button>

      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted">
        <span className="h-px flex-1 bg-line" />
        <span>{messages['auth.or']}</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleAuthButton />
    </form>
  );
}

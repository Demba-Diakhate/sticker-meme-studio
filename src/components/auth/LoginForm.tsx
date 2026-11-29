'use client';

import { useActionState } from 'react';
import { signIn } from '@/features/auth/actions';
import type { AuthState } from '@/types/auth';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { GoogleAuthButton } from './GoogleAuthButton';

const initialState: AuthState = {};

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, action, pending] = useActionState(signIn, initialState);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={nextPath ?? '/dashboard'} />

      <Field
        label="Adresse email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="vous@exemple.com"
        required
        error={state.fieldErrors?.email?.[0]}
      />

      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••"
        required
        error={state.fieldErrors?.password?.[0]}
      />

      {state.error ? (
        <p role="alert" className="rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" fullWidth disabled={pending}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </Button>

      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-slate-500">
        <span className="h-px flex-1 bg-white/10" />
        <span>ou</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <GoogleAuthButton />
    </form>
  );
}

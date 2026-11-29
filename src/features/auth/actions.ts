'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { safeNextPath } from '@/lib/permissions/routes';
import { getSiteUrl, isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import {
  loginSchema,
  registerSchema,
  resetSchema,
  updatePasswordSchema,
} from '@/lib/validations/auth';
import type { AuthFieldErrors, AuthState } from '@/types/auth';
import { requireUser } from './session';

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

const AUTH_FIELDS = [
  'displayName',
  'email',
  'password',
  'confirmPassword',
] as const;

const OAUTH_NEXT_COOKIE = 'oauth_next';
const OAUTH_COOKIE_MAX_AGE = 10 * 60;

type AuthField = (typeof AUTH_FIELDS)[number];

function fieldErrors(error: z.ZodError): AuthFieldErrors {
  const result: Partial<Record<AuthField, string[]>> = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key !== 'string' || !AUTH_FIELDS.includes(key as AuthField)) {
      continue;
    }

    const field = key as AuthField;
    (result[field] ??= []).push(issue.message);
  }

  return result;
}

function notConfigured(): AuthState {
  return {
    error:
      'L’authentification n’est pas configurée. renseignez les variables Supabase dans .env.local.',
  };
}

/** Messages stables côté client : les détails bruts de Supabase ne sont jamais renvoyés. */
function friendlyError(message: string): string {
  const value = message.toLowerCase();

  if (value.includes('invalid login credentials')) {
    return 'Email ou mot de passe incorrect.';
  }
  if (value.includes('email not confirmed')) {
    return 'Veuillez confirmer votre adresse email avant de vous connecter.';
  }
  if (value.includes('user already registered')) {
    return 'Cette adresse email est déjà inscrite.';
  }
  if (value.includes('password should be')) {
    return 'Le mot de passe ne respecte pas les exigences de sécurité.';
  }
  if (value.includes('rate limit')) {
    return 'Trop de tentatives. Réessayez dans quelques instants.';
  }

  return 'Une erreur est survenue. Veuillez réessayer.';
}

export async function signIn(
  _previousState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured();

  const parsed = loginSchema.safeParse({
    email: readString(formData, 'email'),
    password: readString(formData, 'password'),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: friendlyError(error.message) };
  }

  revalidatePath('/', 'layout');
  redirect(safeNextPath(readString(formData, 'next')));
}

/**
 * Démarre le flux OAuth Google en PKCE. Le chemin de retour reste dans un cookie
 * HttpOnly : l'URL de redirection enregistrée dans Supabase reste donc fixe.
 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  if (!isSupabaseConfigured()) {
    redirect('/login?error=oauth');
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${getSiteUrl()}/auth/oauth/callback`,
      queryParams: { prompt: 'select_account' },
    },
  });

  if (error || !data?.url) {
    redirect('/login?error=oauth');
  }

  const cookieStore = await cookies();
  cookieStore.set(OAUTH_NEXT_COOKIE, safeNextPath(readString(formData, 'next')), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });

  redirect(data.url);
}

export async function signUp(
  _previousState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured();

  const parsed = registerSchema.safeParse({
    displayName: readString(formData, 'displayName'),
    email: readString(formData, 'email'),
    password: readString(formData, 'password'),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${getSiteUrl()}/auth/confirm?type=signup&next=/dashboard`,
    },
  });

  if (error) {
    return { error: friendlyError(error.message) };
  }

  revalidatePath('/', 'layout');

  if (!data.session) {
    return {
      success:
        'Votre compte est créé. Confirmez votre adresse email pour vous connecter.',
    };
  }

  redirect('/dashboard');
}

export async function requestPasswordReset(
  _previousState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured();

  const parsed = resetSchema.safeParse({
    email: readString(formData, 'email'),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl()}/auth/confirm?type=recovery&next=/auth/update-password`,
  });

  if (error) {
    return { error: friendlyError(error.message) };
  }

  // Ne révèle pas si l'adresse existe : réponse identique dans tous les cas.
  return {
    success:
      'Si cette adresse est enregistrée, un lien de réinitialisation vous a été envoyé.',
  };
}

export async function updatePassword(
  _previousState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured();

  // Vérification serveur indépendante de la page qui affiche le formulaire.
  await requireUser('/auth/update-password');

  const parsed = updatePasswordSchema.safeParse({
    password: readString(formData, 'password'),
    confirmPassword: readString(formData, 'confirmPassword'),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: friendlyError(error.message) };
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard?password-updated=1');
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) {
    redirect('/');
  }

  const supabase = await createClient();
  await supabase.auth.signOut();

  revalidatePath('/', 'layout');
  redirect('/');
}

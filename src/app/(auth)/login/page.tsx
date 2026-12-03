import { Suspense } from 'react';
import Link from 'next/link';
import { LoginForm } from '@/components/auth/LoginForm';
import { AuthShell } from '@/components/layout/AuthShell';
import { safeNextPath } from '@/lib/permissions/routes';

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>;
};

async function LoginFormWithParams({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const requestedNext = Array.isArray(query.next) ? query.next[0] : query.next;
  const nextPath = safeNextPath(requestedNext ?? null);

  return (
    <>
      {query.error === 'confirmation' ? (
        <p role="alert" className="mb-5 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          Le lien de confirmation est invalide ou a expiré. Demandez-en un nouveau.
        </p>
      ) : null}
      {query.error === 'oauth' ? (
        <p role="alert" className="mb-5 rounded-lg bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          La connexion Google n’a pas abouti. Réessayez ou utilisez votre email et votre mot de passe.
        </p>
      ) : null}
      <LoginForm nextPath={nextPath} />
    </>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <AuthShell
      title="Connexion"
      description="Retrouvez vos projets et continuez à créer vos memes et stickers."
      footer={
        <>
          <p>
            Pas encore de compte ?{' '}
            <Link href="/register" className="font-semibold text-violet-300 hover:text-violet-200">
              Inscrivez-vous
            </Link>
          </p>
          <p className="mt-2">
            <Link href="/forgot-password" className="text-violet-300 hover:text-violet-200">
              Mot de passe oublié ?
            </Link>
          </p>
        </>
      }
    >
      <Suspense
        fallback={<p role="status" className="text-sm text-slate-500">Chargement du formulaire…</p>}
      >
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

import { Suspense } from 'react';
import Link from 'next/link';
import { LoginForm } from '@/components/auth/LoginForm';
import { AuthShell } from '@/components/layout/AuthShell';
import { Alert } from '@/components/ui/Alert';
import { messages } from '@/config/messages.fr.ts';
import { safeNextPath } from '@/lib/permissions/routes';

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>;
};

async function LoginFormWithParams({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const requestedNext = Array.isArray(query.next) ? query.next[0] : query.next;
  const nextPath = safeNextPath(requestedNext ?? null);

  return (
    <div className="space-y-5">
      {query.error === 'confirmation' ? (
        <Alert variant="danger">{messages['auth.error.confirmation']}</Alert>
      ) : null}
      {query.error === 'oauth' ? (
        <Alert variant="danger">{messages['auth.error.oauth']}</Alert>
      ) : null}
      <LoginForm nextPath={nextPath} />
    </div>
  );
}

const FOOTER_LINK =
  'inline-flex min-h-11 items-center font-semibold text-primary hover:text-primary-hover hover:underline';

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <AuthShell
      title={messages['auth.login.title']}
      description={messages['auth.login.description']}
      footer={
        <>
          <p>
            {messages['auth.login.noAccount']}{' '}
            <Link href="/register" className={FOOTER_LINK}>
              {messages['auth.login.registerLink']}
            </Link>
          </p>
          <p>
            <Link href="/forgot-password" className={FOOTER_LINK}>
              {messages['auth.login.forgotLink']}
            </Link>
          </p>
        </>
      }
    >
      <Suspense
        fallback={
          <p role="status" className="text-sm text-muted">
            {messages['auth.login.loading']}
          </p>
        }
      >
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

import Link from 'next/link';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { AuthShell } from '@/components/layout/AuthShell';
import { messages } from '@/config/messages.fr.ts';

export const metadata = { title: messages['auth.register.title'] };

export default function RegisterPage() {
  return (
    <AuthShell
      title={messages['auth.register.title']}
      description={messages['auth.register.description']}
      footer={
        <p>
          {messages['auth.register.hasAccount']}{' '}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center font-semibold text-primary hover:text-primary-hover hover:underline"
          >
            {messages['auth.register.loginLink']}
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}

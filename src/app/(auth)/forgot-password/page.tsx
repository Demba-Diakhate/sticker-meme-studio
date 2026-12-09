import Link from 'next/link';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { AuthShell } from '@/components/layout/AuthShell';
import { messages } from '@/config/messages.fr.ts';

export const metadata = { title: messages['auth.forgot.title'] };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title={messages['auth.forgot.title']}
      description={messages['auth.forgot.description']}
      footer={
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary hover:text-primary-hover hover:underline"
        >
          {messages['auth.forgot.backLogin']}
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

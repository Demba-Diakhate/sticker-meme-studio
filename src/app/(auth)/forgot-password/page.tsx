import Link from 'next/link';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { AuthShell } from '@/components/layout/AuthShell';

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Mot de passe oublié"
      description="Nous vous enverrons un lien permettant de définir un nouveau mot de passe."
      footer={
        <Link href="/login" className="text-violet-300 hover:text-violet-200">
          Retour à la connexion
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

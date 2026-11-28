import { UpdatePasswordForm } from '@/components/auth/UpdatePasswordForm';
import { AuthShell } from '@/components/layout/AuthShell';

export const metadata = {
  title: 'Nouveau mot de passe',
};

export default function UpdatePasswordPage() {
  return (
    <AuthShell
      title="Nouveau mot de passe"
      description="Choisissez un nouveau mot de passe pour sécuriser votre compte."
    >
      <UpdatePasswordForm />
    </AuthShell>
  );
}

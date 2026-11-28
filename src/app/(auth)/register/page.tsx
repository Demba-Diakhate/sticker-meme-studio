import Link from 'next/link';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { AuthShell } from '@/components/layout/AuthShell';

export default function RegisterPage() {
  return (
    <AuthShell
      title="Créer un compte"
      description="Un compte est nécessaire pour utiliser les éditeurs et sauvegarder vos projets."
      footer={
        <p>
          Déjà inscrit ?{' '}
          <Link href="/login" className="font-semibold text-violet-300 hover:text-violet-200">
            Connectez-vous
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}

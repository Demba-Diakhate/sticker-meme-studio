import { UpdatePasswordForm } from '@/components/auth/UpdatePasswordForm';
import { AuthShell } from '@/components/layout/AuthShell';
import { messages } from '@/config/messages.fr.ts';

export const metadata = {
  title: messages['auth.update.title'],
};

export default function UpdatePasswordPage() {
  return (
    <AuthShell
      title={messages['auth.update.title']}
      description={messages['auth.update.description']}
    >
      <UpdatePasswordForm />
    </AuthShell>
  );
}

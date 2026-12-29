import { redirect } from 'next/navigation';
import { isSsoConfigured, startPath } from '@/lib/bhd/identity';
import { RegisterForm } from '@/components/register-form';

export default function RegisterPage() {
  if (isSsoConfigured()) redirect(startPath('/'));
  return <RegisterForm />;
}

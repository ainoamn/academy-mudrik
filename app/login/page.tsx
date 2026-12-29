import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/login-form';
import { isSsoConfigured, safeReturnPath, startPath } from '@/lib/bhd/identity';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ local?: string; next?: string; error?: string }>;
}) {
  const params = await searchParams;
  if (isSsoConfigured() && params.local !== '1') {
    redirect(startPath(safeReturnPath(params.next)));
  }
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

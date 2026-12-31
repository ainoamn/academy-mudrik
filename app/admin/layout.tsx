import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { isStaff } from '@/lib/permissions';
import { PortalFrame } from '@/components/dashboard-shell';

export default async function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/api/auth/admin-entry?next=/ADMIN');
  if (!isStaff(user.role)) redirect('/no-admin');
  return <PortalFrame role="admin">{children}</PortalFrame>;
}

import { AdminOps } from '@/components/admin-ops';
export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <AdminOps section={section} />;
}

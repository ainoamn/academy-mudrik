import { AdminConsole } from '@/components/admin-console';

export default async function AdminConsoleSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <AdminConsole section={section} />;
}

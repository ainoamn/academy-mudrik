import { AdminRecordPage } from '@/components/admin-record';

export default async function AdminRecordRoute({ params }: { params: Promise<{ section: string; id: string }> }) {
  const { section, id } = await params;
  return <AdminRecordPage section={section} id={id} />;
}

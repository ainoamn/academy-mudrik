import { StudentGroupDetail } from '@/components/student-group-detail';

export default async function StudentGroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentGroupDetail groupId={id} />;
}

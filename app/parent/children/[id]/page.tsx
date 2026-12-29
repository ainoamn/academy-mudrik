import { ParentPortal } from '@/components/parent-portal';
export default async function ParentChildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ParentPortal section="children" childId={id} />;
}

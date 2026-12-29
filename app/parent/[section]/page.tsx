import { ParentPortal } from '@/components/parent-portal';
import { HomeworkBoard } from '@/components/homework-board';
export default async function ParentSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'homework') return <HomeworkBoard role="parent" />;
  return <ParentPortal section={section} />;
}

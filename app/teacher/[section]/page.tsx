import { TeacherOps } from '@/components/teacher-ops';
import { HomeworkBoard } from '@/components/homework-board';
export default async function TeacherSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'homework') return <HomeworkBoard role="teacher" />;
  return <TeacherOps section={section} />;
}

import { LearnerPortal } from '@/components/learner-portal';
import { HomeworkBoard } from '@/components/homework-board';
import { SectionPage } from '@/components/section-page';

const LEARNER = new Set(['wird', 'companion', 'discipline', 'support', 'settings', 'plan']);

export default async function StudentSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'homework') return <HomeworkBoard role="student" />;
  if (LEARNER.has(section)) return <LearnerPortal section={section} />;
  return <SectionPage role="student" section={section} />;
}

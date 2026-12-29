import { SectionPage } from '@/components/section-page';
export default async function TeacherSectionPage({ params }: { params: Promise<{ section: string }> }) { const { section } = await params; return <SectionPage role="teacher" section={section} />; }

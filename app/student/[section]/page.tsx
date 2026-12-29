import { SectionPage } from '@/components/section-page';
export default async function StudentSectionPage({ params }: { params: Promise<{ section: string }> }) { const { section } = await params; return <SectionPage role="student" section={section} />; }

import { SectionPage } from '@/components/section-page';
export default async function ParentSectionPage({ params }: { params: Promise<{ section: string }> }) { const { section } = await params; return <SectionPage role="parent" section={section} />; }

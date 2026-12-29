import { SectionPage } from '@/components/section-page';
export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) { const { section } = await params; return <SectionPage role="admin" section={section} />; }

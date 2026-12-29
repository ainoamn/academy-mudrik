import { SiteHeader } from '@/components/site-header';
import { prisma } from '@/lib/prisma';
import { getRequestLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/messages';

export default async function TeachersPage() {
  const locale = await getRequestLocale();
  const teachers = await prisma.teacherProfile.findMany({
    where: { approvedAt: { not: null }, employmentStatus: 'ACTIVE', user: { status: 'ACTIVE' } },
    include: { user: { select: { fullName: true } } },
    orderBy: { approvedAt: 'desc' },
  });
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container">
        <div className="catalog-intro">
          <span className="section-kicker">{translate(locale, 'teachersKicker')}</span>
          <h1>{translate(locale, 'teachersTitle')}</h1>
          <p>{translate(locale, 'teachersLead')}</p>
        </div>
        <div className="group-grid">
          {teachers.map((row) => <article className="group-card" key={row.id}>
            <h3>{row.user.fullName}</h3>
            <p>{row.qualifications || translate(locale, 'teacherApproved')}</p>
            <div className="group-meta"><span>{row.specializations.join(' · ') || translate(locale, 'quranTeaching')}</span></div>
            {row.biography && <p>{row.biography}</p>}
          </article>)}
          {!teachers.length && <div className="empty-state">{translate(locale, 'teachersEmpty')}</div>}
        </div>
      </div>
    </main>
  </>;
}

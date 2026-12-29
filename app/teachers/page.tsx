import { SiteHeader } from '@/components/site-header';
import { prisma } from '@/lib/prisma';

export default async function TeachersPage() {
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
          <span className="section-kicker">هيئة التدريس</span>
          <h1>معلمونا ومعلماتنا</h1>
          <p>هيئة معتمدة تدرّس التلاوة والحفظ والتجويد وفق منهج الأكاديمية.</p>
        </div>
        <div className="group-grid">
          {teachers.map((row) => <article className="group-card" key={row.id}>
            <h3>{row.user.fullName}</h3>
            <p>{row.qualifications || 'معلم معتمد'}</p>
            <div className="group-meta"><span>{row.specializations.join(' · ') || 'تعليم القرآن'}</span></div>
            {row.biography && <p>{row.biography}</p>}
          </article>)}
          {!teachers.length && <div className="empty-state">تُعرض الأسماء بعد اعتماد المعلمين.</div>}
        </div>
      </div>
    </main>
  </>;
}

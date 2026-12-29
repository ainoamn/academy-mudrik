import { SiteHeader } from '@/components/site-header';
import { prisma } from '@/lib/prisma';

export default async function VerifyCertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const certificate = await prisma.certificate.findUnique({
    where: { verificationCode: code.toUpperCase() },
    include: { student: { include: { user: true } } },
  });
  const valid = Boolean(certificate && certificate.status === 'ISSUED');
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="catalog-intro">
          <span className="section-kicker">التحقق من الشهادة</span>
          <h1>{valid ? 'شهادة صادرة ومعتمدة' : 'تعذر التحقق من هذه الشهادة'}</h1>
          <p>{valid ? 'البيانات أدناه مطابقة لسجل الأكاديمية.' : 'رمز التحقق غير موجود أو الشهادة غير صادرة.'}</p>
        </div>
        {valid && certificate && <section className="panel">
          <div className="list-row"><div className="list-copy"><strong>{certificate.title}</strong><small>{certificate.certificateNo}</small></div></div>
          <div className="list-row"><div className="list-copy"><strong>{certificate.student.user.fullName}</strong><small>اسم الطالب</small></div></div>
          <div className="list-row"><div className="list-copy"><strong>{certificate.issuedAt ? certificate.issuedAt.toISOString().slice(0, 10) : '—'}</strong><small>تاريخ الإصدار</small></div></div>
          {certificate.description && <div className="list-row"><div className="list-copy"><strong>{certificate.description}</strong></div></div>}
        </section>}
      </div>
    </main>
  </>;
}

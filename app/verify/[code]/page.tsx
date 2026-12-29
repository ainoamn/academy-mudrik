import { SiteHeader } from '@/components/site-header';
import { prisma } from '@/lib/prisma';
import { getRequestLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/messages';

export default async function VerifyCertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const locale = await getRequestLocale();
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
          <span className="section-kicker">{translate(locale, 'verifyKicker')}</span>
          <h1>{valid ? translate(locale, 'verifyOk') : translate(locale, 'verifyBad')}</h1>
          <p>{valid ? translate(locale, 'verifyOkLead') : translate(locale, 'verifyBadLead')}</p>
        </div>
        {valid && certificate && <section className="panel">
          <div className="list-row"><div className="list-copy"><strong>{certificate.title}</strong><small>{certificate.certificateNo}</small></div></div>
          <div className="list-row"><div className="list-copy"><strong>{certificate.student.user.fullName}</strong><small>{translate(locale, 'studentName')}</small></div></div>
          <div className="list-row"><div className="list-copy"><strong>{certificate.issuedAt ? certificate.issuedAt.toISOString().slice(0, 10) : '—'}</strong><small>{translate(locale, 'issuedAt')}</small></div></div>
          {certificate.description && <div className="list-row"><div className="list-copy"><strong>{certificate.description}</strong></div></div>}
        </section>}
      </div>
    </main>
  </>;
}

'use client';

import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { termsItems } from '@/lib/i18n/messages';

export default function TermsPage() {
  const { locale, t } = useLocale();
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('termsKicker')}</span>
          <h1>{t('termsTitle')}</h1>
          <p>{t('termsLead')}</p>
        </div>
        <section className="panel">
          {termsItems[locale].map((rule, index) => <div className="list-row" key={rule}><div className="list-copy"><strong>{index + 1}. {rule}</strong></div></div>)}
        </section>
        <div className="hero-buttons" style={{ justifyContent: 'center', marginTop: 24 }}>
          <Link href="/admissions" className="btn btn-primary">{t('termsAgree')}</Link>
        </div>
      </div>
    </main>
  </>;
}

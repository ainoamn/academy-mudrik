'use client';

import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { howSteps } from '@/lib/i18n/messages';

export default function HowToRegisterPage() {
  const { locale, t } = useLocale();
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container">
        <div className="catalog-intro">
          <span className="section-kicker">{t('howKicker')}</span>
          <h1>{t('howTitle')}</h1>
          <p>{t('howLead')}</p>
        </div>
        <div className="steps-grid">
          {howSteps[locale].map(([title, text], index) => <div className="step-card" key={title}><div className="step-number">{`0${index + 1}`}</div><h3>{title}</h3><p>{text}</p></div>)}
        </div>
        <div className="hero-buttons" style={{ justifyContent: 'center', marginTop: 28 }}>
          <Link href="/terms" className="btn btn-secondary">{t('footerTerms')}</Link>
          <Link href="/admissions" className="btn btn-primary">{t('startRegister')}</Link>
        </div>
      </div>
    </main>
  </>;
}

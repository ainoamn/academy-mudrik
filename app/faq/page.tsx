'use client';

import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { faqItems } from '@/lib/i18n/messages';

export default function FaqPage() {
  const { locale, t } = useLocale();
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 860 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('faqKicker')}</span>
          <h1>{t('faqTitle')}</h1>
          <p>{t('faqLead')}</p>
        </div>
        {faqItems[locale].map(([question, answer]) => <section className="panel" key={question} style={{ marginBottom: 12 }}><div className="panel-head"><div><h2>{question}</h2><p>{answer}</p></div></div></section>)}
      </div>
    </main>
  </>;
}

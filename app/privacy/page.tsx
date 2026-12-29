'use client';

import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { privacyItems } from '@/lib/i18n/messages';

export default function PrivacyPage() {
  const { locale, t } = useLocale();
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('privacyKicker')}</span>
          <h1>{t('privacyTitle')}</h1>
          <p>{t('privacyLead')}</p>
        </div>
        <section className="panel">
          {privacyItems[locale].map((item, index) => <div className="list-row" key={item}><div className="list-copy"><strong>{index + 1}. {item}</strong></div></div>)}
        </section>
      </div>
    </main>
  </>;
}

'use client';

import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { newsItems } from '@/lib/i18n/messages';

export default function NewsPage() {
  const { locale, t } = useLocale();
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 860 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('newsKicker')}</span>
          <h1>{t('newsTitle')}</h1>
          <p>{t('newsLead')}</p>
        </div>
        {newsItems[locale].map(([title, body]) => <section className="panel" key={title} style={{ marginBottom: 12 }}><div className="panel-head"><div><h2>{title}</h2><p>{body}</p></div></div></section>)}
      </div>
    </main>
  </>;
}

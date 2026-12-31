'use client';

import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { useLiveQuery } from '@/lib/use-live-query';
import { newsItems } from '@/lib/i18n/messages';

type SiteItem = { slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string };

export default function NewsPage() {
  const { locale, t } = useLocale();
  const { data } = useLiveQuery<{ contents: SiteItem[] }>('/api/public/site-content');
  const items = (data?.contents || []).filter((row) => row.slug.startsWith('news-'));
  const rows = items.length
    ? items.map((row) => [locale === 'en' ? row.titleEn : row.titleAr, locale === 'en' ? row.bodyEn : row.bodyAr] as const)
    : newsItems[locale];
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 860 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('newsKicker')}</span>
          <h1>{t('newsTitle')}</h1>
          <p>{t('newsLead')}</p>
        </div>
        {rows.map(([title, body]) => <section className="panel" key={title} style={{ marginBottom: 12 }}><div className="panel-head"><div><h2>{title}</h2><p>{body}</p></div></div></section>)}
      </div>
    </main>
  </>;
}

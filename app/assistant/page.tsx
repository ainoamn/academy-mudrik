'use client';

import { FormEvent, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';

export default function AssistantPage() {
  const { locale, t } = useLocale();
  const [input, setInput] = useState('');
  const [answer, setAnswer] = useState(t('assistantHello'));
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: input, locale }),
      });
      const data = await response.json();
      setAnswer(data.answer || data.message || t('lookupFail'));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('navAssistant')}</span>
          <h1>{t('assistantTitle')}</h1>
          <p>{t('assistantLead')}</p>
        </div>
        <section className="panel">
          <p>{answer}</p>
          <form onSubmit={onSubmit}>
            <label className="form-field"><span>{t('assistantPlaceholder')}</span><input value={input} onChange={(e) => setInput(e.target.value)} /></label>
            <button className="btn btn-primary" type="submit" disabled={busy}>{t('assistantSend')}</button>
          </form>
        </section>
      </div>
    </main>
  </>;
}

'use client';

import { FormEvent, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { useLocale } from '@/components/locale-provider';
import { api } from '@/lib/api-client';

export default function AdmissionStatusPage() {
  const { t } = useLocale();
  const [requestNumber, setRequestNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<{
    studentName: string;
    requestNumber: string;
    statusLabel: string;
    program?: string | null;
    level?: string | null;
    reviewNotes?: string | null;
  } | null>(null);
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult(null);
    try {
      setResult(await api(`/api/admissions/status?requestNumber=${encodeURIComponent(requestNumber)}&phone=${encodeURIComponent(phone)}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('lookupFail'));
    }
  }

  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="catalog-intro">
          <span className="section-kicker">{t('statusKicker')}</span>
          <h1>{t('statusTitle')}</h1>
          <p>{t('statusLead')}</p>
        </div>
        <form className="panel" onSubmit={onSubmit}>
          <label className="form-field"><span>{t('requestNumber')}</span><input value={requestNumber} onChange={(e) => setRequestNumber(e.target.value)} placeholder="AZ-2026-0142" /></label>
          <label className="form-field"><span>{t('parentPhone')}</span><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="91110001" /></label>
          <button className="btn btn-primary" type="submit">{t('lookup')}</button>
          {error && <div className="form-message">{error}</div>}
        </form>
        {result && <section className="panel" style={{ marginTop: 16 }}>
          <div className="list-row"><div className="list-copy"><strong>{result.studentName}</strong><small>{result.requestNumber}</small></div><span className="status-pill">{result.statusLabel}</span></div>
          <div className="list-row"><div className="list-copy"><strong>{result.program || t('programPending')}</strong><small>{result.level || t('levelAfter')}</small></div></div>
          {result.reviewNotes && <div className="list-row"><div className="list-copy"><strong>{t('admissionNote')}</strong><small>{result.reviewNotes}</small></div></div>}
        </section>}
      </div>
    </main>
  </>;
}

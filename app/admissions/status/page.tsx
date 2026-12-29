'use client';

import { FormEvent, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { api } from '@/lib/api-client';

export default function AdmissionStatusPage() {
  const [requestNumber, setRequestNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult(null);
    try {
      setResult(await api(`/api/admissions/status?requestNumber=${encodeURIComponent(requestNumber)}&phone=${encodeURIComponent(phone)}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الاستعلام.');
    }
  }

  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="catalog-intro">
          <span className="section-kicker">متابعة الطلب</span>
          <h1>حالة طلب الالتحاق</h1>
          <p>أدخل رقم الطلب ورقم هاتف ولي الأمر كما وردا عند التسجيل.</p>
        </div>
        <form className="panel" onSubmit={onSubmit}>
          <label className="form-field"><span>رقم الطلب</span><input value={requestNumber} onChange={(e) => setRequestNumber(e.target.value)} placeholder="AZ-2026-0142" /></label>
          <label className="form-field"><span>هاتف ولي الأمر</span><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="91110001" /></label>
          <button className="btn btn-primary" type="submit">استعلام</button>
          {error && <div className="form-message">{error}</div>}
        </form>
        {result && <section className="panel" style={{ marginTop: 16 }}>
          <div className="list-row"><div className="list-copy"><strong>{result.studentName}</strong><small>{result.requestNumber}</small></div><span className="status-pill">{result.statusLabel}</span></div>
          <div className="list-row"><div className="list-copy"><strong>{result.program || 'البرنامج قيد التحديد'}</strong><small>{result.level || 'المستوى بعد التقييم'}</small></div></div>
          {result.reviewNotes && <div className="list-row"><div className="list-copy"><strong>ملاحظة القبول</strong><small>{result.reviewNotes}</small></div></div>}
        </section>}
      </div>
    </main>
  </>;
}

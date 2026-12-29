'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

export function ParentFees() {
  const { pick } = useLocale();
  const [invoices, setInvoices] = useState<{ id: string; invoiceNumber: string; total: string; status: string; student?: { user: { fullName: string } } | null }[]>([]);
  const [subscriptions, setSubscriptions] = useState<{ id: string; status: string; amount: string; student: { user: { fullName: string } }; courseEnrollment: { course: { title: string } } }[]>([]);
  useEffect(() => {
    api<{ invoices: typeof invoices; subscriptions: typeof subscriptions }>('/api/finance').then((result) => {
      setInvoices(result.invoices);
      setSubscriptions(result.subscriptions);
    }).catch(() => undefined);
  }, []);
  async function pay(invoiceId: string) {
    const result = await api<{ checkoutUrl: string }>('/api/payments/checkout', { method: 'POST', body: JSON.stringify({ invoiceId }) });
    window.location.href = result.checkoutUrl;
  }
  return <DashboardShell role="parent" activePath="/parent/fees" title={pick('الرسوم والاشتراكات', 'Fees and subscriptions')} subtitle={pick('متابعة رسوم برامج الأبناء والفواتير وحالة المدفوعات.', 'Follow children’s programme fees, invoices, and payment status.')} userName={pick('ولي الأمر', 'Parent')}>
    <section className="panel"><div className="panel-head"><div><h2>{pick('اشتراكات الأبناء', 'Children’s subscriptions')}</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الطالب', 'Student')}</th><th>{pick('الكورس', 'Course')}</th><th>{pick('الرسوم', 'Fee')}</th><th>{pick('الحالة', 'Status')}</th></tr></thead><tbody>
        {subscriptions.map((s) => <tr key={s.id}><td>{s.student.user.fullName}</td><td>{s.courseEnrollment.course.title}</td><td>{String(s.amount)}</td><td>{s.status}</td></tr>)}
      </tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>{pick('الفواتير', 'Invoices')}</h2></div></div>
      {invoices.map((invoice) => <div className="list-row" key={invoice.id}><div className="list-copy"><strong>{invoice.invoiceNumber}</strong><small>{invoice.student?.user.fullName} · {invoice.status}</small></div><b>{String(invoice.total)} {pick('ر.ع', 'OMR')}</b>{invoice.status !== 'PAID' && <button className="action-btn" onClick={() => pay(invoice.id)}>{pick('سداد', 'Pay')}</button>}</div>)}
    </section>
  </DashboardShell>;
}

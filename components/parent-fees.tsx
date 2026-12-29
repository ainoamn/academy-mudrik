'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

export function ParentFees() {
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
  return <DashboardShell role="parent" activePath="/parent/fees" title="الرسوم والاشتراكات" subtitle="متابعة رسوم برامج الأبناء والفواتير وحالة المدفوعات." userName="ولي الأمر">
    <section className="panel"><div className="panel-head"><div><h2>اشتراكات الأبناء</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>الطالب</th><th>الكورس</th><th>الرسوم</th><th>الحالة</th></tr></thead><tbody>
        {subscriptions.map((s) => <tr key={s.id}><td>{s.student.user.fullName}</td><td>{s.courseEnrollment.course.title}</td><td>{String(s.amount)}</td><td>{s.status}</td></tr>)}
      </tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>الفواتير</h2></div></div>
      {invoices.map((invoice) => <div className="list-row" key={invoice.id}><div className="list-copy"><strong>{invoice.invoiceNumber}</strong><small>{invoice.student?.user.fullName} · {invoice.status}</small></div><b>{String(invoice.total)} ر.ع</b>{invoice.status !== 'PAID' && <button className="action-btn" onClick={() => pay(invoice.id)}>سداد</button>}</div>)}
    </section>
  </DashboardShell>;
}

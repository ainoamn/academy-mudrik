'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { Check, X } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

export function TeacherApplicationsQueue() {
  const { pick } = useLocale();
  const [rows, setRows] = useState<{ id: string; applicationNumber: string; fullName: string; specializations: string[]; teachingPreference: string; status: string }[]>([]);
  const [error, setError] = useState('');
  async function load() {
    const result = await api<{ applications: typeof rows }>('/api/teachers/applications');
    setRows(result.applications);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  async function update(id: string, status: string) {
    await api(`/api/teachers/applications/${id}`, { method: 'PATCH', body: JSON.stringify({ status, reviewNotes: status === 'REJECTED' ? pick('لم يستوف الشروط', 'Did not meet the conditions') : pick('تم الاعتماد بعد المراجعة', 'Approved after review') }) });
    await load();
  }
  return <DashboardShell role="admin" activePath="/admin/teacher-applications" title={pick('طلبات انضمام المعلمين', 'Teacher applications')} subtitle={pick('مراجعة طلبات التدريس والتحقق من المؤهلات والاعتماد.', 'Review teaching applications, check qualifications, and approve.')} userName={pick('مدير الأكاديمية', 'Academy admin')}>
    {error && <div className="form-message">{error}</div>}
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('رقم الطلب', 'Request no.')}</th><th>{pick('المتقدم', 'Applicant')}</th><th>{pick('التخصص', 'Specialty')}</th><th>{pick('التعاون', 'Cooperation')}</th><th>{pick('الحالة', 'Status')}</th><th>{pick('الإجراء', 'Action')}</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r.id}><td>{r.applicationNumber}</td><td>{r.fullName}</td><td>{r.specializations.join(pick('، ', ', '))}</td><td>{r.teachingPreference}</td><td>{r.status}</td><td>
        <button className="action-btn" onClick={() => update(r.id, 'APPROVED')}><Check size={12} /> {pick('اعتماد', 'Approve')}</button>
        <button className="action-btn" onClick={() => update(r.id, 'REJECTED')}><X size={12} /> {pick('رفض', 'Reject')}</button>
      </td></tr>)}
    </tbody></table></div></section>
  </DashboardShell>;
}

export function FinanceOperations() {
  const { pick } = useLocale();
  const [payments, setPayments] = useState<{ id: string; reference: string; amount: string; status: string; student?: { user: { fullName: string } } | null }[]>([]);
  const [invoices, setInvoices] = useState<{ id: string; invoiceNumber: string; total: string; status: string }[]>([]);
  async function load() {
    const result = await api<{ payments: typeof payments; invoices: typeof invoices }>('/api/finance');
    setPayments(result.payments);
    setInvoices(result.invoices);
  }
  useEffect(() => { load().catch(() => undefined); }, []);
  async function confirm(reference: string) {
    await api('/api/payments/confirm-manual', { method: 'POST', body: JSON.stringify({ reference }) });
    await load();
  }
  return <DashboardShell role="admin" activePath="/admin/finance" title={pick('المدفوعات والاشتراكات', 'Payments and subscriptions')} subtitle={pick('إدارة الفواتير والمدفوعات وتأكيد التحصيل بعد التحقق.', 'Manage invoices and payments, and confirm collection after verification.')} userName={pick('مدير الأكاديمية', 'Academy admin')}>
    <section className="panel"><div className="panel-head"><div><h2>{pick('الفواتير', 'Invoices')}</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الرقم', 'Number')}</th><th>{pick('المبلغ', 'Amount')}</th><th>{pick('الحالة', 'Status')}</th></tr></thead><tbody>{invoices.map((i) => <tr key={i.id}><td>{i.invoiceNumber}</td><td>{String(i.total)}</td><td>{i.status}</td></tr>)}</tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>{pick('المدفوعات', 'Payments')}</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('المرجع', 'Reference')}</th><th>{pick('الطالب', 'Student')}</th><th>{pick('المبلغ', 'Amount')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
        {payments.map((p) => <tr key={p.id}><td>{p.reference}</td><td>{p.student?.user.fullName || '—'}</td><td>{String(p.amount)}</td><td>{p.status}</td><td>{p.status === 'PENDING' && <button className="action-btn" onClick={() => confirm(p.reference)}>{pick('تأكيد يدوي', 'Confirm manually')}</button>}</td></tr>)}
      </tbody></table></div>
    </section>
  </DashboardShell>;
}

export function EngagementOperations() {
  const { pick } = useLocale();
  const [rewards, setRewards] = useState<{ id: string; title: string; student: { user: { fullName: string } } }[]>([]);
  const [behavior, setBehavior] = useState<{ id: string; title: string; student: { user: { fullName: string } } }[]>([]);
  useEffect(() => {
    api<{ rewards: typeof rewards; behavior: typeof behavior }>('/api/rewards').then((result) => {
      setRewards(result.rewards);
      setBehavior(result.behavior);
    }).catch(() => undefined);
  }, []);
  return <DashboardShell role="admin" activePath="/admin/engagement" title={pick('التحفيز والانضباط', 'Motivation and discipline')} subtitle={pick('سجل المكافآت والتنبيهات المعتمدة.', 'Record of approved rewards and alerts.')} userName={pick('مدير الأكاديمية', 'Academy admin')}>
    <section className="panel"><div className="panel-head"><div><h2>{pick('المكافآت', 'Rewards')}</h2></div></div>{rewards.map((r) => <div className="list-row" key={r.id}><div className="list-copy"><strong>{r.student.user.fullName} · {r.title}</strong></div></div>)}</section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>{pick('التنبيهات', 'Alerts')}</h2></div></div>{behavior.map((r) => <div className="list-row" key={r.id}><div className="list-copy"><strong>{r.student.user.fullName} · {r.title}</strong></div></div>)}</section>
  </DashboardShell>;
}

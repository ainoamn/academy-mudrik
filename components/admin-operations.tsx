'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { Check, X } from 'lucide-react';
import { api } from '@/lib/api-client';

export function TeacherApplicationsQueue() {
  const [rows, setRows] = useState<{ id: string; applicationNumber: string; fullName: string; specializations: string[]; teachingPreference: string; status: string }[]>([]);
  const [error, setError] = useState('');
  async function load() {
    const result = await api<{ applications: typeof rows }>('/api/teachers/applications');
    setRows(result.applications);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  async function update(id: string, status: string) {
    await api(`/api/teachers/applications/${id}`, { method: 'PATCH', body: JSON.stringify({ status, reviewNotes: status === 'REJECTED' ? 'لم يستوف الشروط' : 'تم الاعتماد بعد المراجعة' }) });
    await load();
  }
  return <DashboardShell role="admin" activePath="/admin/teacher-applications" title="طلبات انضمام المعلمين" subtitle="مراجعة طلبات التدريس والتحقق من المؤهلات والاعتماد." userName="مدير الأكاديمية">
    {error && <div className="form-message">{error}</div>}
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>رقم الطلب</th><th>المتقدم</th><th>التخصص</th><th>التعاون</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r.id}><td>{r.applicationNumber}</td><td>{r.fullName}</td><td>{r.specializations.join('، ')}</td><td>{r.teachingPreference}</td><td>{r.status}</td><td>
        <button className="action-btn" onClick={() => update(r.id, 'APPROVED')}><Check size={12} /> اعتماد</button>
        <button className="action-btn" onClick={() => update(r.id, 'REJECTED')}><X size={12} /> رفض</button>
      </td></tr>)}
    </tbody></table></div></section>
  </DashboardShell>;
}

export function FinanceOperations() {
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
  return <DashboardShell role="admin" activePath="/admin/finance" title="المدفوعات والاشتراكات" subtitle="إدارة الفواتير والمدفوعات وتأكيد التحصيل بعد التحقق." userName="مدير الأكاديمية">
    <section className="panel"><div className="panel-head"><div><h2>الفواتير</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>الرقم</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>{invoices.map((i) => <tr key={i.id}><td>{i.invoiceNumber}</td><td>{String(i.total)}</td><td>{i.status}</td></tr>)}</tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>المدفوعات</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>المرجع</th><th>الطالب</th><th>المبلغ</th><th>الحالة</th><th></th></tr></thead><tbody>
        {payments.map((p) => <tr key={p.id}><td>{p.reference}</td><td>{p.student?.user.fullName || '—'}</td><td>{String(p.amount)}</td><td>{p.status}</td><td>{p.status === 'PENDING' && <button className="action-btn" onClick={() => confirm(p.reference)}>تأكيد يدوي</button>}</td></tr>)}
      </tbody></table></div>
    </section>
  </DashboardShell>;
}

export function EngagementOperations() {
  const [rewards, setRewards] = useState<{ id: string; title: string; student: { user: { fullName: string } } }[]>([]);
  const [behavior, setBehavior] = useState<{ id: string; title: string; student: { user: { fullName: string } } }[]>([]);
  useEffect(() => {
    api<{ rewards: typeof rewards; behavior: typeof behavior }>('/api/rewards').then((result) => {
      setRewards(result.rewards);
      setBehavior(result.behavior);
    }).catch(() => undefined);
  }, []);
  return <DashboardShell role="admin" activePath="/admin/engagement" title="التحفيز والانضباط" subtitle="سجل المكافآت والتنبيهات المعتمدة." userName="مدير الأكاديمية">
    <section className="panel"><div className="panel-head"><div><h2>المكافآت</h2></div></div>{rewards.map((r) => <div className="list-row" key={r.id}><div className="list-copy"><strong>{r.student.user.fullName} · {r.title}</strong></div></div>)}</section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>التنبيهات</h2></div></div>{behavior.map((r) => <div className="list-row" key={r.id}><div className="list-copy"><strong>{r.student.user.fullName} · {r.title}</strong></div></div>)}</section>
  </DashboardShell>;
}

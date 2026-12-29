'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { Users, GraduationCap, BookOpen, Check, X } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type AdminDash = {
  name: string;
  metrics: { students: number; teachers: number; groups: number; pendingRequests: number };
};

type Admission = {
  id: string;
  requestNumber: string;
  studentName: string;
  guardianPhone: string;
  status: string;
  recitationFileId?: string | null;
  program?: { name: string } | null;
};

export function AdminDashboard() {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<AdminDash | null>(null);
  const [requests, setRequests] = useState<Admission[]>([]);
  const [error, setError] = useState('');
  async function load() {
    const [dash, admissions] = await Promise.all([
      api<AdminDash>('/api/dashboard'),
      api<{ requests: Admission[] }>('/api/admissions'),
    ]);
    setData(dash);
    setRequests(admissions.requests.filter((row) => row.status === 'NEW' || row.status === 'UNDER_REVIEW' || row.status === 'NEEDS_ASSESSMENT'));
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function review(id: string, status: 'ACCEPTED' | 'REJECTED' | 'NEEDS_ASSESSMENT') {
    await api(`/api/admissions/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await load();
  }

  return <DashboardShell role="admin" activePath="/admin" title={en ? 'Administration dashboard' : 'لوحة الإدارة العليا'} subtitle={en ? 'A full view of academy performance, users, programmes, and admission requests.' : 'نظرة شاملة على أداء الأكاديمية والمستخدمين والبرامج وطلبات الالتحاق.'} userName={data?.name || (en ? 'Academy admin' : 'مدير الأكاديمية')}>
    {error && <div className="form-message">{error}</div>}
    <div className="metrics-grid">
      <Metric icon={Users} value={String(data?.metrics.students ?? 0)} label={pick('إجمالي الطلاب المسجلين', 'Registered students')} />
      <Metric icon={GraduationCap} value={String(data?.metrics.teachers ?? 0)} label={pick('المعلمين والمعلمات', 'Teachers')} />
      <Metric icon={BookOpen} value={String(data?.metrics.groups ?? 0)} label={pick('الحلقات النشطة', 'Active circles')} />
    </div>
    <div className="callout"><div><strong>{pick('التسكين والتقارير', 'Placement and reports')}</strong><p>{pick('راجع الطلاب بلا حلقة، واستمع لتلاوة القبول قبل القرار.', 'Review students without a circle, and listen to the admission recitation before deciding.')}</p></div><Link className="btn btn-primary" href="/admin/placement">{pick('التسكين الذكي', 'Smart placement')}</Link></div>
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('طلبات الالتحاق الجديدة', 'New admission requests')}</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('رقم الطلب', 'Request no.')}</th><th>{pick('اسم الطالب', 'Student name')}</th><th>{pick('البرنامج', 'Programme')}</th><th>{pick('التلاوة', 'Recitation')}</th><th>{pick('الحالة', 'Status')}</th><th>{pick('الإجراء', 'Action')}</th></tr></thead><tbody>
        {requests.map((r) => <tr key={r.id}><td>{r.requestNumber}</td><td>{r.studentName}</td><td>{r.program?.name || '—'}</td><td>{r.recitationFileId ? <audio controls src={`/api/files/${r.recitationFileId}`} style={{ height: 28, maxWidth: 180 }} /> : '—'}</td><td>{r.status}</td><td>
          <button className="action-btn" onClick={() => review(r.id, 'NEEDS_ASSESSMENT')}>{pick('تقييم', 'Assess')}</button>
          <button className="action-btn" onClick={() => review(r.id, 'ACCEPTED')}><Check size={11} /> {pick('قبول', 'Accept')}</button>
          <button className="action-btn" onClick={() => review(r.id, 'REJECTED')}><X size={11} /> {pick('رفض', 'Reject')}</button>
        </td></tr>)}
      </tbody></table></div>
      {!requests.length && <div className="empty-state">{pick('لا توجد طلبات بانتظار المراجعة.', 'No requests awaiting review.')}</div>}
    </section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17}/></span></div><strong>{value}</strong><small>{label}</small></div>; }

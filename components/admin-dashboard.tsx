'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { Users, GraduationCap, BookOpen, Check, X } from 'lucide-react';
import { api } from '@/lib/api-client';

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

  return <DashboardShell role="admin" activePath="/admin" title="لوحة الإدارة العليا" subtitle="نظرة شاملة على أداء الأكاديمية والمستخدمين والبرامج وطلبات الالتحاق." userName={data?.name || 'مدير الأكاديمية'}>
    {error && <div className="form-message">{error}</div>}
    <div className="metrics-grid">
      <Metric icon={Users} value={String(data?.metrics.students ?? 0)} label="إجمالي الطلاب المسجلين" />
      <Metric icon={GraduationCap} value={String(data?.metrics.teachers ?? 0)} label="المعلمين والمعلمات" />
      <Metric icon={BookOpen} value={String(data?.metrics.groups ?? 0)} label="الحلقات النشطة" />
    </div>
    <div className="callout"><div><strong>التسكين والتقارير</strong><p>راجع الطلاب بلا حلقة، واستمع لتلاوة القبول قبل القرار.</p></div><Link className="btn btn-primary" href="/admin/placement">التسكين الذكي</Link></div>
    <section className="panel">
      <div className="panel-head"><div><h2>طلبات الالتحاق الجديدة</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>رقم الطلب</th><th>اسم الطالب</th><th>البرنامج</th><th>التلاوة</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>
        {requests.map((r) => <tr key={r.id}><td>{r.requestNumber}</td><td>{r.studentName}</td><td>{r.program?.name || '—'}</td><td>{r.recitationFileId ? <audio controls src={`/api/files/${r.recitationFileId}`} style={{ height: 28, maxWidth: 180 }} /> : '—'}</td><td>{r.status}</td><td>
          <button className="action-btn" onClick={() => review(r.id, 'NEEDS_ASSESSMENT')}>تقييم</button>
          <button className="action-btn" onClick={() => review(r.id, 'ACCEPTED')}><Check size={11} /> قبول</button>
          <button className="action-btn" onClick={() => review(r.id, 'REJECTED')}><X size={11} /> رفض</button>
        </td></tr>)}
      </tbody></table></div>
      {!requests.length && <div className="empty-state">لا توجد طلبات بانتظار المراجعة.</div>}
    </section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17}/></span></div><strong>{value}</strong><small>{label}</small></div>; }

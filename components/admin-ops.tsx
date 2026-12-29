'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

export function AdminOps({ section }: { section: string }) {
  const titles: Record<string, [string, string]> = {
    users: ['المستخدمون والصلاحيات', 'حسابات المنصة وأدوارها وحالتها.'],
    reports: ['التقارير والتحليلات', 'مؤشرات التشغيل وتصدير كشف الطلاب.'],
    settings: ['إعدادات النظام', 'حالة التكاملات الخارجية دون كشف الأسرار.'],
    placement: ['التسكين الذكي', 'اقتراح حلقة مناسبة حسب المستوى والسعة.'],
  };
  const [title, subtitle] = titles[section] || ['مساحة الإدارة', ''];
  return <DashboardShell role="admin" activePath={`/admin/${section}`} title={title} subtitle={subtitle} userName="مدير الأكاديمية">
    {section === 'users' ? <UsersBoard /> : section === 'reports' ? <ReportsBoard /> : section === 'settings' ? <SettingsBoard /> : section === 'placement' ? <PlacementBoard /> : <div className="empty-state">لا توجد سجلات إضافية في هذه الشاشة حالياً.</div>}
  </DashboardShell>;
}

function UsersBoard() {
  const [users, setUsers] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  async function load() { setUsers((await api<{ users: any[] }>('/api/users')).users); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <div className="table-wrap"><table className="data-table"><thead><tr><th>الاسم</th><th>الهاتف</th><th>الدور</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>
      {users.map((row) => <tr key={row.id}><td>{row.fullName}</td><td>{row.phone}</td><td>{row.role}</td><td>{row.status}</td><td>
        <button className="action-btn" onClick={async () => { await api('/api/users', { method: 'PATCH', body: JSON.stringify({ id: row.id, status: row.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }) }); await load(); }}>{row.status === 'ACTIVE' ? 'إيقاف' : 'تفعيل'}</button>
      </td></tr>)}
    </tbody></table></div>
  </section>;
}

function ReportsBoard() {
  const [data, setData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('شهادة إتمام حلقة');
  const [message, setMessage] = useState('');
  async function load() {
    const [reports, groups] = await Promise.all([api('/api/reports'), api<{ groups: any[] }>('/api/groups')]);
    setData(reports);
    const rows = groups.groups.flatMap((group) => group.enrollments.map((row: any) => row.student));
    setStudents(rows);
    setStudentId((current) => current || rows[0]?.id || '');
  }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <>
    {message && <div className="form-message">{message}</div>}
    <section className="panel" style={{ marginBottom: 16 }}>
      <div className="panel-head"><div><h2>إصدار شهادة</h2></div></div>
      <label className="form-field"><span>الطالب</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{students.map((row) => <option key={row.id} value={row.id}>{row.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>عنوان الشهادة</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <button className="btn btn-primary" onClick={async () => { const result = await api<{ certificate: { verificationCode: string } }>('/api/certificates', { method: 'POST', body: JSON.stringify({ studentId, title }) }); setMessage(`صدرت الشهادة. رمز التحقق ${result.certificate.verificationCode}`); }}>إصدار</button>
    </section>
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data?.metrics.students ?? 0}</strong><small>الطلاب</small></div>
      <div className="metric-card"><strong>{data?.metrics.attendanceRate ?? 0}%</strong><small>نسبة الحضور</small></div>
      <div className="metric-card"><strong>{data?.metrics.openWarnings ?? 0}</strong><small>إنذارات مفتوحة</small></div>
      <div className="metric-card"><strong>{data?.metrics.pendingHomework ?? 0}</strong><small>واجبات معلّقة</small></div>
    </div>
    <div className="callout"><div><strong>تصدير كشف الطلاب</strong><p>ملف CSV بالعربية لبرامج الجداول.</p></div><a className="btn btn-primary" href="/api/reports?format=csv">تنزيل CSV</a></div>
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>الرقم</th><th>الاسم</th><th>المستوى</th><th>الحالة</th><th>الحلقات</th></tr></thead><tbody>
      {(data?.students || []).map((row: any) => <tr key={row.code}><td>{row.code}</td><td>{row.name}</td><td>{row.level || '—'}</td><td>{row.status}</td><td>{row.groups || '—'}</td></tr>)}
    </tbody></table></div></section>
  </>;
}

function SettingsBoard() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/settings').then(setData).catch(() => undefined); }, []);
  const items = data?.integrations || {};
  return <section className="panel">
    <div className="list-row"><div className="list-copy"><strong>الفصل المباشر LiveKit</strong><small>{items.livekit ? 'مضبوط' : 'بانتظار المفاتيح'}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>واتساب</strong><small>{items.whatsapp ? 'مضبوط' : 'الإشعارات داخل المنصة فقط'}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>البريد</strong><small>{items.email ? 'مضبوط' : 'غير مفعّل'}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>الدفع</strong><small>{items.payments || 'manual'}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>دخول BHD الموحّد</strong><small>{items.bhd ? 'مضبوط' : 'راجع متغيرات البيئة'}</small></div></div>
  </section>;
}

function PlacementBoard() {
  const [data, setData] = useState<any>(null);
  const [message, setMessage] = useState('');
  async function load() { setData(await api('/api/placement/suggest')); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <>
    {message && <div className="form-message">{message}</div>}
    <section className="panel"><div className="panel-head"><div><h2>طلاب بلا حلقة</h2><p>يُقترح الصف حسب المستوى المعتمد والسعة المتبقية.</p></div></div>
      {(data?.suggestions || []).map((row: any) => <div className="list-row" key={row.studentId}><div className="list-copy"><strong>{row.name} · {row.level || 'بدون مستوى'}</strong><small>{row.matches[0] ? `${row.matches[0].name} · ${row.matches[0].seats} مقاعد` : 'لا توجد حلقة مطابقة حالياً'}</small></div>
        {row.matches[0] && <button className="action-btn" onClick={async () => { await api('/api/placement/suggest', { method: 'POST', body: JSON.stringify({ studentId: row.studentId, groupId: row.matches[0].id }) }); setMessage('تم تسكين الطالب في الحلقة المقترحة.'); await load(); }}>تسكين</button>}
      </div>)}
      {!data?.suggestions?.length && <div className="empty-state">لا يوجد طلاب بانتظار التسكين.</div>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>طلبات المستوى</h2></div></div>
      {(data?.pending || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName}</strong><small>{row.requestedLevel?.name} · {row.status}</small></div></div>)}
    </section>
  </>;
}

'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

export function AdminOps({ section }: { section: string }) {
  const { pick } = useLocale();
  const titles: Record<string, [string, string]> = {
    users: [pick('المستخدمون والصلاحيات', 'Users and permissions'), pick('حسابات المنصة وأدوارها وحالتها.', 'Platform accounts, roles, and status.')],
    reports: [pick('التقارير والتحليلات', 'Reports and analytics'), pick('مؤشرات التشغيل وتصدير كشف الطلاب.', 'Operating indicators and student list export.')],
    settings: [pick('إعدادات النظام', 'System settings'), pick('حالة التكاملات الخارجية دون كشف الأسرار.', 'External integration status without exposing secrets.')],
    placement: [pick('التسكين الذكي', 'Smart placement'), pick('اقتراح حلقة مناسبة حسب المستوى والسعة.', 'Suggest a suitable circle by level and remaining capacity.')],
  };
  const [title, subtitle] = titles[section] || [pick('مساحة الإدارة', 'Admin space'), ''];
  return <DashboardShell role="admin" activePath={`/admin/${section}`} title={title} subtitle={subtitle} userName={pick('مدير الأكاديمية', 'Academy admin')}>
    {section === 'users' ? <UsersBoard /> : section === 'reports' ? <ReportsBoard /> : section === 'settings' ? <SettingsBoard /> : section === 'placement' ? <PlacementBoard /> : <div className="empty-state">{pick('لا توجد سجلات إضافية في هذه الشاشة حالياً.', 'No extra records on this screen yet.')}</div>}
  </DashboardShell>;
}

function UsersBoard() {
  const { pick } = useLocale();
  const [users, setUsers] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  async function load() { setUsers((await api<{ users: any[] }>('/api/users')).users); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الاسم', 'Name')}</th><th>{pick('الهاتف', 'Phone')}</th><th>{pick('الدور', 'Role')}</th><th>{pick('الحالة', 'Status')}</th><th>{pick('إجراء', 'Action')}</th></tr></thead><tbody>
      {users.map((row) => <tr key={row.id}><td>{row.fullName}</td><td>{row.phone}</td><td>{row.role}</td><td>{row.status}</td><td>
        <button className="action-btn" onClick={async () => { await api('/api/users', { method: 'PATCH', body: JSON.stringify({ id: row.id, status: row.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }) }); await load(); }}>{row.status === 'ACTIVE' ? pick('إيقاف', 'Suspend') : pick('تفعيل', 'Activate')}</button>
      </td></tr>)}
    </tbody></table></div>
  </section>;
}

function ReportsBoard() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState(pick('شهادة إتمام حلقة', 'Circle completion certificate'));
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
      <div className="panel-head"><div><h2>{pick('إصدار شهادة', 'Issue a certificate')}</h2></div></div>
      <label className="form-field"><span>{pick('الطالب', 'Student')}</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{students.map((row) => <option key={row.id} value={row.id}>{row.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>{pick('عنوان الشهادة', 'Certificate title')}</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <button className="btn btn-primary" onClick={async () => { const result = await api<{ certificate: { verificationCode: string } }>('/api/certificates', { method: 'POST', body: JSON.stringify({ studentId, title }) }); setMessage(pick(`صدرت الشهادة. رمز التحقق ${result.certificate.verificationCode}`, `Certificate issued. Verification code ${result.certificate.verificationCode}`)); }}>{pick('إصدار', 'Issue')}</button>
    </section>
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data?.metrics.students ?? 0}</strong><small>{pick('الطلاب', 'Students')}</small></div>
      <div className="metric-card"><strong>{data?.metrics.attendanceRate ?? 0}%</strong><small>{pick('نسبة الحضور', 'Attendance rate')}</small></div>
      <div className="metric-card"><strong>{data?.metrics.openWarnings ?? 0}</strong><small>{pick('إنذارات مفتوحة', 'Open warnings')}</small></div>
      <div className="metric-card"><strong>{data?.metrics.pendingHomework ?? 0}</strong><small>{pick('واجبات معلّقة', 'Pending homework')}</small></div>
    </div>
    <div className="callout"><div><strong>{pick('تصدير كشف الطلاب', 'Export the student list')}</strong><p>{pick('CSV وExcel وتقرير قابل للطباعة والحفظ PDF.', 'CSV, Excel, and a printable report that can be saved as PDF.')}</p></div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><a className="btn btn-primary" href="/api/reports?format=csv">{pick('تنزيل CSV', 'Download CSV')}</a><a className="btn btn-secondary" href="/api/reports?format=xls">{pick('تنزيل Excel', 'Download Excel')}</a><a className="btn btn-secondary" href="/admin/reports/print" target="_blank" rel="noreferrer">{pick('طباعة التقرير', 'Print report')}</a></div></div>
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الرقم', 'Number')}</th><th>{pick('الاسم', 'Name')}</th><th>{pick('المستوى', 'Level')}</th><th>{pick('الحالة', 'Status')}</th><th>{pick('الحلقات', 'Circles')}</th></tr></thead><tbody>
      {(data?.students || []).map((row: any) => <tr key={row.code}><td>{row.code}</td><td>{row.name}</td><td>{row.level || '—'}</td><td>{row.status}</td><td>{row.groups || '—'}</td></tr>)}
    </tbody></table></div></section>
  </>;
}

function SettingsBoard() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/settings').then(setData).catch(() => undefined); }, []);
  const items = data?.integrations || {};
  return <section className="panel">
    <div className="list-row"><div className="list-copy"><strong>{pick('الفصل المباشر LiveKit', 'Live classroom LiveKit')}</strong><small>{items.livekit ? pick('مضبوط', 'Configured') : pick('بانتظار المفاتيح', 'Waiting for keys')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('واتساب', 'WhatsApp')}</strong><small>{items.whatsapp ? pick('مضبوط', 'Configured') : pick('الإشعارات داخل المنصة فقط', 'In-platform notices only')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('البريد', 'Email')}</strong><small>{items.email ? pick('مضبوط', 'Configured') : pick('غير مفعّل', 'Not enabled')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('الدفع', 'Payments')}</strong><small>{items.thawani ? pick('ثواني جاهز', 'Thawani ready') : (items.payments || 'manual')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('المساعد', 'Assistant')}</strong><small>{items.assistant === 'model' ? pick('نموذج خارجي مضبوط', 'External model configured') : pick('معرفة محلية داخل المنصة', 'Local knowledge inside the platform')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('دخول BHD الموحّد', 'Unified BHD sign-in')}</strong><small>{items.bhd ? pick('مضبوط', 'Configured') : pick('راجع متغيرات البيئة', 'Check environment variables')}</small></div></div>
  </section>;
}

function PlacementBoard() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  const [message, setMessage] = useState('');
  async function load() { setData(await api('/api/placement/suggest')); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <>
    {message && <div className="form-message">{message}</div>}
    <section className="panel"><div className="panel-head"><div><h2>{pick('طلاب بلا حلقة', 'Students without a circle')}</h2><p>{pick('يُقترح الصف حسب المستوى المعتمد والسعة المتبقية.', 'The class is suggested by approved level and remaining capacity.')}</p></div></div>
      {(data?.suggestions || []).map((row: any) => <div className="list-row" key={row.studentId}><div className="list-copy"><strong>{row.name} · {row.level || pick('بدون مستوى', 'No level')}</strong><small>{row.matches[0] ? `${row.matches[0].name} · ${row.matches[0].seats} ${pick('مقاعد', 'seats')}` : pick('لا توجد حلقة مطابقة حالياً', 'No matching circle right now')}</small></div>
        {row.matches[0] && <button className="action-btn" onClick={async () => { await api('/api/placement/suggest', { method: 'POST', body: JSON.stringify({ studentId: row.studentId, groupId: row.matches[0].id }) }); setMessage(pick('تم تسكين الطالب في الحلقة المقترحة.', 'Student placed in the suggested circle.')); await load(); }}>{pick('تسكين', 'Place')}</button>}
      </div>)}
      {!data?.suggestions?.length && <div className="empty-state">{pick('لا يوجد طلاب بانتظار التسكين.', 'No students waiting for placement.')}</div>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>{pick('طلبات المستوى', 'Level requests')}</h2></div></div>
      {(data?.pending || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName}</strong><small>{row.requestedLevel?.name} · {row.status}</small></div></div>)}
    </section>
  </>;
}

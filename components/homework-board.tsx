'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

const STATUS: Record<string, string> = { ASSIGNED: 'بانتظار التسليم', SUBMITTED: 'مُسلَّم', REVIEWED: 'مراجع', LATE: 'متأخر' };

export function HomeworkBoard({ role }: { role: 'student' | 'parent' | 'teacher' | 'admin' }) {
  const [rows, setRows] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');

  async function load() {
    const result = await api<{ homework: any[] }>('/api/homework');
    setRows(result.homework);
    if (role === 'teacher' || role === 'admin') {
      const groupData = await api<{ groups: any[] }>('/api/groups');
      setGroups(groupData.groups);
      setStudentId((current) => current || groupData.groups[0]?.enrollments?.[0]?.student?.id || '');
    }
    if (role === 'student') {
      const me = await api<{ student: { name: string } }>('/api/students/me');
      setName(me.student.name);
    }
  }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, [role]);
  const students = groups.flatMap((group) => (group.enrollments || []).map((row: any) => row.student));

  return <DashboardShell role={role} activePath={`/${role}/homework`} title="الواجبات" subtitle="إسناد الواجب، تسليمه، ومراجعته مع إشعار ولي الأمر." userName={name || (role === 'teacher' ? 'المعلم' : role === 'parent' ? 'ولي الأمر' : 'مستخدم الأكاديمية')}>
    {message && <div className="form-message">{message}</div>}
    {(role === 'teacher' || role === 'admin') && <section className="panel" style={{ marginBottom: 16 }}>
      <div className="panel-head"><div><h2>إسناد واجب</h2></div></div>
      <label className="form-field"><span>الطالب</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{students.map((row: any) => <option key={row.id} value={row.id}>{row.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>العنوان</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="form-field"><span>التفاصيل</span><textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} /></label>
      <label className="form-field"><span>موعد التسليم</span><input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></label>
      <button className="btn btn-primary" onClick={async () => { try { await api('/api/homework', { method: 'POST', body: JSON.stringify({ studentId, title, details, dueAt: dueAt || undefined }) }); setTitle(''); setDetails(''); setMessage('تم إسناد الواجب وإشعار الأسرة.'); await load(); } catch (err) { setMessage(err instanceof Error ? err.message : 'تعذر الإسناد.'); } }}>حفظ الواجب</button>
    </section>}
    <section className="panel">
      {rows.map((row) => <div className="list-row" key={row.id}>
        <div className="list-copy"><strong>{row.title}</strong><small>{row.student?.user?.fullName} · {STATUS[row.status] || row.status}{row.dueAt ? ` · ${String(row.dueAt).slice(0, 10)}` : ''}{row.details ? ` · ${row.details}` : ''}{row.reviewNotes ? ` · ${row.reviewNotes}` : ''}</small></div>
        {(role === 'student' || role === 'parent') && row.status === 'ASSIGNED' && <button className="action-btn" onClick={async () => { await api('/api/homework', { method: 'PATCH', body: JSON.stringify({ id: row.id }) }); await load(); }}>تسليم</button>}
        {(role === 'teacher' || role === 'admin') && row.status !== 'REVIEWED' && <><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملاحظة المراجعة" /><button className="action-btn" onClick={async () => { await api('/api/homework', { method: 'PATCH', body: JSON.stringify({ id: row.id, reviewNotes: notes }) }); setNotes(''); await load(); }}>اعتماد</button></>}
      </div>)}
      {!rows.length && <div className="empty-state">لا توجد واجبات حالياً.</div>}
    </section>
  </DashboardShell>;
}

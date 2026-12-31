'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLiveQuery } from '@/lib/use-live-query';
import { useLocale } from './locale-provider';
import { homeworkLabel } from '@/lib/i18n/labels';

export function HomeworkBoard({ role }: { role: 'student' | 'parent' | 'teacher' | 'admin' }) {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const homeworkQuery = useLiveQuery<{ homework: any[] }>('/api/homework');
  const groupQuery = useLiveQuery<{ groups: any[] }>(role === 'teacher' || role === 'admin' ? '/api/groups' : null);
  const meQuery = useLiveQuery<{ student: { name: string } }>(role === 'student' ? '/api/students/me' : null);
  const rows = homeworkQuery.data?.homework || [];
  const groups = groupQuery.data?.groups || [];
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const name = meQuery.data?.student.name || '';

  async function load() {
    await Promise.all([homeworkQuery.load(), groupQuery.load(), meQuery.load()]);
  }
  useEffect(() => { if (!studentId && groups[0]?.enrollments?.[0]?.student?.id) setStudentId(groups[0].enrollments[0].student.id); }, [groups, studentId]);
  const students = groups.flatMap((group) => (group.enrollments || []).map((row: any) => row.student));
  const fallbackName = role === 'teacher' ? pick('المعلم', 'Teacher') : role === 'parent' ? pick('ولي الأمر', 'Parent') : pick('مستخدم الأكاديمية', 'Academy user');

  return <DashboardShell role={role} activePath={`/${role}/homework`} title={pick('الواجبات', 'Homework')} subtitle={pick('إسناد الواجب، تسليمه، ومراجعته مع إشعار ولي الأمر.', 'Assign, submit, and review homework, with a notice to the parent.')} userName={name || fallbackName}>
    {(message || homeworkQuery.error) && <div className="form-message">{message || homeworkQuery.error}</div>}
    {(role === 'teacher' || role === 'admin') && <section className="panel" style={{ marginBottom: 16 }}>
      <div className="panel-head"><div><h2>{pick('إسناد واجب', 'Assign homework')}</h2></div></div>
      <label className="form-field"><span>{pick('الطالب', 'Student')}</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{students.map((row: any) => <option key={row.id} value={row.id}>{row.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>{pick('العنوان', 'Title')}</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="form-field"><span>{pick('التفاصيل', 'Details')}</span><textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} /></label>
      <label className="form-field"><span>{pick('موعد التسليم', 'Due date')}</span><input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></label>
      <button className="btn btn-primary" onClick={async () => { try { await api('/api/homework', { method: 'POST', body: JSON.stringify({ studentId, title, details, dueAt: dueAt || undefined }) }); setTitle(''); setDetails(''); setMessage(pick('تم إسناد الواجب وإشعار الأسرة.', 'Homework assigned and the family notified.')); await load(); } catch (err) { setMessage(err instanceof Error ? err.message : pick('تعذر الإسناد.', 'Could not assign homework.')); } }}>{pick('حفظ الواجب', 'Save homework')}</button>
    </section>}
    <section className="panel">
      {rows.map((row) => <div className="list-row" key={row.id}>
        <div className="list-copy"><strong>{row.title}</strong><small>{row.student?.user?.fullName} · {homeworkLabel(row.status, en)}{row.dueAt ? ` · ${String(row.dueAt).slice(0, 10)}` : ''}{row.details ? ` · ${row.details}` : ''}{row.reviewNotes ? ` · ${row.reviewNotes}` : ''}</small></div>
        {(role === 'student' || role === 'parent') && row.status === 'ASSIGNED' && <button className="action-btn" onClick={async () => { await api('/api/homework', { method: 'PATCH', body: JSON.stringify({ id: row.id }) }); await load(); }}>{pick('تسليم', 'Submit')}</button>}
        {(role === 'teacher' || role === 'admin') && row.status !== 'REVIEWED' && <><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={pick('ملاحظة المراجعة', 'Review note')} /><button className="action-btn" onClick={async () => { await api('/api/homework', { method: 'PATCH', body: JSON.stringify({ id: row.id, reviewNotes: notes }) }); setNotes(''); await load(); }}>{pick('اعتماد', 'Approve')}</button></>}
      </div>)}
      {!rows.length && <div className="empty-state">{pick('لا توجد واجبات حالياً.', 'No homework yet.')}</div>}
    </section>
  </DashboardShell>;
}

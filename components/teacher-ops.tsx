'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

export function TeacherOps({ section }: { section: string }) {
  const { pick } = useLocale();
  const titles: Record<string, [string, string]> = {
    groups: [pick('مجموعاتي', 'My groups'), pick('حلقاتك وطلابها ومواعيدها.', 'Your circles, students, and times.')],
    attendance: [pick('الحضور والغياب', 'Attendance'), pick('تسجيل حضور الحلقة الحالية.', 'Record attendance for the current circle.')],
    wird: [pick('مراجعة الورد', 'Wird review'), pick('متابعة تمام الطلاب اليومي.', 'Follow students’ daily completion.')],
    discipline: [pick('الأعذار والانضباط', 'Excuses and discipline'), pick('مراجعة الأعذار والإنذارات وتوصيات الاستبعاد.', 'Review excuses, warnings, and exclusion recommendations.')],
    evaluations: [pick('التقييمات والتسميع', 'Assessments and recitation'), pick('تسجيل درجة منشورة تظهر فوراً لولي الأمر.', 'Record a published grade that appears immediately for the parent.')],
    support: [pick('الدعم والرسائل', 'Support and messages'), pick('متابعة تذاكر الطلاب وأولياء الأمور.', 'Follow tickets from students and parents.')],
    settings: [pick('إعدادات الحساب', 'Account settings'), pick('بيانات المعلم.', 'Teacher details.')],
  };
  const [title, subtitle] = titles[section] || [pick('مساحة المعلم', 'Teacher space'), ''];
  return <DashboardShell role="teacher" activePath={`/teacher/${section}`} title={title} subtitle={subtitle} userName={pick('المعلم', 'Teacher')}>
    {section === 'attendance' || section === 'groups' ? <AttendanceBoard /> : section === 'wird' ? <WirdReview /> : section === 'discipline' ? <TeacherDiscipline /> : section === 'evaluations' ? <EvaluationForm /> : section === 'support' ? <TeacherSupport /> : <div className="empty-state">{pick('لا توجد إعدادات إضافية حالياً.', 'No extra settings yet.')}</div>}
  </DashboardShell>;
}

function AttendanceBoard() {
  const { pick } = useLocale();
  const [groups, setGroups] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  useEffect(() => {
    Promise.all([api<{ groups: any[] }>('/api/groups'), api<{ sessions: any[] }>('/api/attendance')]).then(([g, a]) => { setGroups(g.groups); setSessions(a.sessions); }).catch((err) => setMessage(err.message));
  }, []);
  const group = groups[0];
  const sessionId = sessions[0]?.id;
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الطالب', 'Student')}</th><th>{pick('الحضور', 'Attendance')}</th></tr></thead><tbody>
      {(group?.enrollments || []).map((row: any) => <tr key={row.student.id}><td>{row.student.user.fullName}</td><td>
        <button className="action-btn" disabled={!sessionId} onClick={() => api('/api/attendance', { method: 'POST', body: JSON.stringify({ sessionId, studentId: row.student.id, status: 'PRESENT' }) }).then(() => setMessage(pick('تم حفظ الحضور.', 'Attendance saved.')))}>{pick('حاضر', 'Present')}</button>
        <button className="action-btn" disabled={!sessionId} onClick={() => api('/api/attendance', { method: 'POST', body: JSON.stringify({ sessionId, studentId: row.student.id, status: 'ABSENT' }) }).then(() => setMessage(pick('تم حفظ الغياب.', 'Absence saved.')))}>{pick('غائب', 'Absent')}</button>
        <button className="action-btn" disabled={!sessionId} onClick={() => api('/api/attendance', { method: 'POST', body: JSON.stringify({ sessionId, studentId: row.student.id, status: 'EXCUSED' }) }).then(() => setMessage(pick('تم حفظ العذر.', 'Excuse saved.')))}>{pick('بعذر', 'Excused')}</button>
      </td></tr>)}
    </tbody></table></div>
  </section>;
}

function WirdReview() {
  const { pick } = useLocale();
  const [records, setRecords] = useState<any[]>([]);
  useEffect(() => { api<{ records: any[] }>('/api/wird').then((result) => setRecords(result.records)).catch(() => undefined); }, []);
  return <section className="panel">{records.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {String(row.wirdDate).slice(0, 10)}</strong><small>{row.newPortion || row.revisionPortion || row.status}</small></div></div>)}{!records.length && <div className="empty-state">{pick('لا يوجد ورد مسجّل بعد.', 'No wird recorded yet.')}</div>}</section>;
}

function TeacherDiscipline() {
  const { pick } = useLocale();
  const [excuses, setExcuses] = useState<any[]>([]);
  const [warnings, setWarnings] = useState<any[]>([]);
  async function load() {
    const [e, d] = await Promise.all([api<{ excuses: any[] }>('/api/excuses'), api<{ warnings: any[] }>('/api/discipline')]);
    setExcuses(e.excuses); setWarnings(d.warnings);
  }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <>
    <section className="panel"><div className="panel-head"><div><h2>{pick('طلبات العذر', 'Excuse requests')}</h2></div></div>{excuses.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName}</strong><small>{row.reason} · {row.status}</small></div>{row.status === 'PENDING' && <><button className="action-btn" onClick={async () => { await api(`/api/excuses/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'APPROVED' }) }); await load(); }}>{pick('قبول', 'Accept')}</button><button className="action-btn" onClick={async () => { await api(`/api/excuses/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'REJECTED' }) }); await load(); }}>{pick('رفض', 'Reject')}</button></>}</div>)}</section>
    <section className="panel"><div className="panel-head"><div><h2>{pick('الإنذارات', 'Warnings')}</h2></div></div>{warnings.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.title}</strong><small>{row.details}</small></div></div>)}</section>
  </>;
}

function EvaluationForm() {
  const { pick } = useLocale();
  const [groups, setGroups] = useState<any[]>([]);
  const [studentId, setStudentId] = useState('');
  const [score, setScore] = useState('90');
  const [notes, setNotes] = useState('');
  const [surahNumber, setSurah] = useState('68');
  const [startVerse, setStart] = useState('1');
  const [endVerse, setEnd] = useState('5');
  const [message, setMessage] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  async function load() {
    const [groupData, rec] = await Promise.all([api<{ groups: any[] }>('/api/groups'), api<{ records: any[] }>('/api/assessments')]);
    setGroups(groupData.groups);
    setStudentId((current) => current || groupData.groups[0]?.enrollments[0]?.student.id || '');
    setRecords(rec.records);
  }
  useEffect(() => { load().catch(() => undefined); }, []);
  const students = groups.flatMap((group) => group.enrollments.map((row: any) => row.student));
  return <>
    <section className="panel">
      {message && <div className="form-message">{message}</div>}
      <label className="form-field"><span>{pick('الطالب', 'Student')}</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{students.map((row: any) => <option key={row.id} value={row.id}>{row.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>{pick('رقم السورة', 'Surah number')}</span><input value={surahNumber} onChange={(e) => setSurah(e.target.value)} /></label>
      <label className="form-field"><span>{pick('من آية', 'From verse')}</span><input value={startVerse} onChange={(e) => setStart(e.target.value)} /></label>
      <label className="form-field"><span>{pick('إلى آية', 'To verse')}</span><input value={endVerse} onChange={(e) => setEnd(e.target.value)} /></label>
      <label className="form-field"><span>{pick('ملاحظة التسميع', 'Recitation note')}</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} /></label>
      <button className="btn btn-secondary" onClick={async () => { await api('/api/assessments', { method: 'POST', body: JSON.stringify({ studentId, recordType: 'RECITATION', surahNumber: Number(surahNumber), startVerse: Number(startVerse), endVerse: Number(endVerse), teacherNotes: notes }) }); setMessage(pick('سُجّل التسميع وظهر في ملف الطالب وولي الأمر.', 'Recitation recorded and shown in the student and parent files.')); await load(); }}>{pick('تسجيل التسميع', 'Record recitation')}</button>
      <label className="form-field"><span>{pick('الدرجة', 'Score')}</span><input value={score} onChange={(e) => setScore(e.target.value)} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/assessments', { method: 'POST', body: JSON.stringify({ kind: 'assessment', studentId, score: Number(score), gradeLabel: `${score} / 100`, strengths: notes, assessmentType: 'RECITATION' }) }); setMessage(pick('نُشر التقييم وظهر في ملف ولي الأمر.', 'Assessment published and shown in the parent file.')); }}>{pick('نشر التقييم', 'Publish assessment')}</button>
    </section>
    <section className="panel"><div className="panel-head"><div><h2>{pick('سجل التسميع', 'Recitation log')}</h2></div></div>{records.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {pick('سورة', 'Surah')} {row.surahNumber} {row.startVerse}–{row.endVerse}</strong><small>{row.teacherNotes || row.recordType}</small></div></div>)}</section>
  </>;
}

function TeacherSupport() {
  const { pick } = useLocale();
  const [tickets, setTickets] = useState<any[]>([]);
  const [reply, setReply] = useState('');
  async function load() { const result = await api<{ tickets: any[] }>('/api/support'); setTickets(result.tickets); }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <section className="panel">{tickets.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.subject}</strong><small>{row.body}</small></div><input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={pick('الرد', 'Reply')} /><button className="action-btn" onClick={async () => { await api(`/api/support/${row.id}`, { method: 'PATCH', body: JSON.stringify({ staffReply: reply }) }); setReply(''); await load(); }}>{pick('رد', 'Reply')}</button></div>)}</section>;
}

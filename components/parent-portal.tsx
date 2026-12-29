'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';
import { WEEKDAYS_AR, WEEKDAYS_EN } from '@/lib/muscat';
import { academicStatusLabel, attendanceLabel, homeworkLabel } from '@/lib/i18n/labels';

type ChildRow = {
  id: string;
  student: {
    id: string;
    studentCode: string;
    linkPin: string;
    academicStatus: string;
    user: { fullName: string };
    currentLevel?: { name: string } | null;
    enrollments: { group: { name: string; schedules: { dayOfWeek: number; startTime: string }[]; videoRooms: { roomCode: string }[] } }[];
  };
};

export function ParentPortal({ section, childId }: { section: string; childId?: string }) {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const titles: Record<string, [string, string]> = {
    children: [pick('أبنائي', 'My children'), pick('ملفات الأبناء، الربط برمز، والمتابعة اليومية لكل ابن.', 'Child files, PIN linking, and daily follow-up for each child.')],
    wird: [pick('الورد اليومي', 'Daily wird'), pick('تسجيل الورد وتأكيده لكل ابن بشكل مستقل.', 'Record and confirm wird for each child separately.')],
    schedule: [pick('جدول الحلقات', 'Circle schedule'), pick('مواعيد الحلقات بتوقيت مسقط ودخول الفصل من المنصة.', 'Circle times in Muscat time, with classroom entry from the platform.')],
    reports: [pick('التقارير والتقييمات', 'Reports and assessments'), pick('الحضور والتسميع والدرجات المنشورة لكل ابن.', 'Attendance, recitation, and published grades for each child.')],
    discipline: [pick('الأعذار والإنذارات', 'Excuses and warnings'), pick('تقديم عذر، متابعة الإنذارات، وطلب إعادة القيد.', 'Submit an excuse, follow warnings, and request re-enrolment.')],
    support: [pick('الدعم والرسائل', 'Support and messages'), pick('اعتراض على حضور أو درجة، وطلب مساعدة من داخل الحساب.', 'Object to attendance or a grade, and ask for help from the account.')],
    settings: [pick('إعدادات الحساب', 'Account settings'), pick('بيانات ولي الأمر ورموز ربط الأبناء.', 'Parent details and child link PINs.')],
  };
  const [title, subtitle] = childId ? [pick('ملف الابن', 'Child file'), pick('الحضور والورد والتقييمات والإنذارات في مكان واحد.', 'Attendance, wird, assessments, and warnings in one place.')] : (titles[section] || [pick('بوابة ولي الأمر', 'Parent portal'), '']);
  return <DashboardShell role="parent" activePath={childId ? '/parent/children' : `/parent/${section}`} title={title} subtitle={subtitle} userName={en ? 'Parent' : 'ولي الأمر'}>
    {childId ? <ChildFile id={childId} /> : section === 'children' ? <ChildrenBoard /> : section === 'wird' ? <WirdBoard /> : section === 'schedule' ? <ScheduleBoard /> : section === 'reports' ? <ReportsBoard /> : section === 'discipline' ? <DisciplineBoard /> : section === 'support' ? <SupportBoard /> : <SettingsBoard />}
  </DashboardShell>;
}

function ChildrenBoard() {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');
  async function load() {
    const result = await api<{ children: ChildRow[] }>('/api/parent/children');
    setChildren(result.children);
  }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <>
    {message && <div className="form-message">{message}</div>}
    <div className="dashboard-grid">
      <section className="panel">
        <div className="panel-head"><div><h2>{pick('إضافة ابن جديد', 'Add a new child')}</h2></div></div>
        <label className="form-field"><span>{pick('اسم الابن', 'Child name')}</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn btn-primary" onClick={async () => { await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ fullName: name, consent: true }) }); setName(''); await load(); }}>{pick('حفظ وربط الحساب', 'Save and link account')}</button>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>{pick('ربط ابن مسجّل مسبقاً', 'Link an existing student')}</h2><p>{pick('أدخل رقم الطالب ورمز الربط الظاهر في ملفه.', 'Enter the student number and the link PIN shown in the student file.')}</p></div></div>
        <label className="form-field"><span>{pick('رقم الطالب', 'Student number')}</span><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ST-0001" /></label>
        <label className="form-field"><span>{pick('رمز الربط', 'Link PIN')}</span><input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="000000" /></label>
        <button className="btn btn-secondary" onClick={async () => { try { await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ mode: 'link', studentCode: code, linkPin: pin }) }); setMessage(pick('تم ربط الابن بنجاح.', 'Child linked successfully.')); await load(); } catch (err) { setMessage(err instanceof Error ? err.message : pick('تعذر الربط.', 'Could not link the child.')); } }}>{pick('ربط الحساب', 'Link account')}</button>
      </section>
    </div>
    <section className="panel">
      {children.map((row) => <Link href={`/parent/children/${row.student.id}`} className="child-card" key={row.id}>
        <div className="child-avatar">{row.student.user.fullName.slice(0, 1)}</div>
        <div className="child-info"><strong>{row.student.user.fullName}</strong><small>{row.student.currentLevel?.name || pick('بانتظار التسكين', 'Awaiting placement')} · {row.student.studentCode} · {pick('رمز الربط', 'Link PIN')} {row.student.linkPin}</small></div>
        <span className="status-pill">{academicStatusLabel(row.student.academicStatus, en)}</span>
      </Link>)}
      {!children.length && <div className="empty-state">{pick('لا يوجد أبناء مرتبطون بعد.', 'No linked children yet.')}</div>}
    </section>
  </>;
}

function ChildFile({ id }: { id: string }) {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/parent/children/${id}`).then(setData).catch((err) => setError(err.message)); }, [id]);
  if (error) return <div className="form-message">{error}</div>;
  if (!data) return <div className="empty-state">{pick('جارٍ تحميل ملف الابن...', 'Loading the child file...')}</div>;
  const room = data.groups?.[0]?.group?.videoRooms?.[0]?.roomCode;
  return <>
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data.metrics.attendanceRate}%</strong><small>{pick('نسبة الحضور', 'Attendance rate')}</small></div>
      <div className="metric-card"><strong>{data.metrics.wirdToday ? pick('مكتمل', 'Complete') : pick('بانتظار التسجيل', 'Awaiting record')}</strong><small>{pick('ورد اليوم', 'Today’s wird')}</small></div>
      <div className="metric-card"><strong>{data.metrics.openWarnings}</strong><small>{pick('إنذارات مفتوحة', 'Open warnings')}</small></div>
    </div>
    <div className="callout"><div><strong>{data.student.name}</strong><p>{data.student.level || pick('بدون مستوى معتمد', 'No approved level')} · {data.student.code}</p></div>{room && <Link className="btn btn-primary" href={`/classroom/${room}`}>{pick('دخول الحلقة', 'Enter circle')}</Link>}</div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h2>{pick('آخر الحضور', 'Recent attendance')}</h2></div></div>{(data.attendance || []).slice(0, 6).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.session?.title}</strong><small>{attendanceLabel(row.status, en)}</small></div></div>)}</section>
      <section className="panel"><div className="panel-head"><div><h2>{pick('التقييمات المنشورة', 'Published assessments')}</h2></div></div>{(data.assessments || []).slice(0, 6).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.gradeLabel || `${row.score || '—'} / ${row.maxScore}`}</strong><small>{row.strengths || row.improvement || pick('تقييم منشور', 'Published assessment')}</small></div></div>)}</section>
    </div>
    <section className="panel"><div className="panel-head"><div><h2>{pick('الورد الأخير', 'Recent wird')}</h2></div></div>{(data.wird || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{String(row.wirdDate).slice(0, 10)}</strong><small>{row.newPortion || row.revisionPortion || row.recitationPortion}</small></div>{!row.parentConfirmedAt && <button className="action-btn" onClick={async () => { await api('/api/wird', { method: 'PATCH', body: JSON.stringify({ studentId: id, wirdId: row.id }) }); const next = await api(`/api/parent/children/${id}`); setData(next); }}>{pick('تأكيد الورد', 'Confirm wird')}</button>}</div>)}</section>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h2>{pick('الواجبات', 'Homework')}</h2></div></div>{(data.homework || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{homeworkLabel(row.status, en)}</small></div>{row.status === 'ASSIGNED' && <button className="action-btn" onClick={async () => { await api('/api/homework', { method: 'PATCH', body: JSON.stringify({ id: row.id }) }); const next = await api(`/api/parent/children/${id}`); setData(next); }}>{pick('تسليم', 'Submit')}</button>}</div>)}</section>
      <section className="panel"><div className="panel-head"><div><h2>{pick('الشهادات', 'Certificates')}</h2></div></div>{(data.certificates || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.verificationCode}</small></div><a className="action-btn" href={`/verify/${row.verificationCode}`}>{pick('تحقق', 'Verify')}</a></div>)}</section>
    </div>
  </>;
}

function WirdBoard() {
  const { pick } = useLocale();
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [studentId, setStudentId] = useState('');
  const [newPortion, setNewPortion] = useState('');
  const [revisionPortion, setRevision] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => { api<{ children: ChildRow[] }>('/api/parent/children').then((result) => { setChildren(result.children); setStudentId(result.children[0]?.student.id || ''); }).catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <label className="form-field"><span>{pick('الابن', 'Child')}</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{children.map((row) => <option key={row.student.id} value={row.student.id}>{row.student.user.fullName}</option>)}</select></label>
    <label className="form-field"><span>{pick('الحفظ الجديد', 'New memorisation')}</span><input value={newPortion} onChange={(e) => setNewPortion(e.target.value)} /></label>
    <label className="form-field"><span>{pick('المراجعة', 'Review')}</span><input value={revisionPortion} onChange={(e) => setRevision(e.target.value)} /></label>
    <button className="btn btn-primary" onClick={async () => { try { await api('/api/wird', { method: 'POST', body: JSON.stringify({ studentId, newPortion, revisionPortion }) }); setMessage(pick('تم تسجيل الورد وتأكيده.', 'Wird recorded and confirmed.')); } catch (err) { setMessage(err instanceof Error ? err.message : pick('تعذر التسجيل.', 'Could not record wird.')); } }}>{pick('تسجيل ورد اليوم', 'Record today’s wird')}</button>
  </section>;
}

function ScheduleBoard() {
  const { locale, pick } = useLocale();
  const days = locale === 'en' ? WEEKDAYS_EN : WEEKDAYS_AR;
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/dashboard').then(setData).catch(() => undefined); }, []);
  return <section className="panel schedule-list">
    {(data?.children || []).flatMap((child: any) => (child.schedules || []).map((item: any, index: number) => <div className="schedule-item" key={`${child.id}-${index}`}>
      <div className="schedule-time">{item.startTime}<small> {Number(item.startTime.split(':')[0]) < 12 ? pick('ص', 'AM') : pick('م', 'PM')}</small></div>
      <div className="schedule-line" />
      <div className="schedule-info"><strong>{child.name} · {item.group}</strong><small>{days[item.dayOfWeek]}</small></div>
      {item.roomCode && <Link className="btn btn-primary" href={`/classroom/${item.roomCode}`}>{pick('دخول', 'Join')}</Link>}
    </div>))}
    {!data?.children?.some((child: any) => child.schedules?.length) && <div className="empty-state">{pick('لا توجد مواعيد حلقات بعد.', 'No circle times yet.')}</div>}
  </section>;
}

function ReportsBoard() {
  const { pick } = useLocale();
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  useEffect(() => {
    api<{ children: ChildRow[] }>('/api/parent/children').then(async (result) => {
      setChildren(result.children);
      const loaded = await Promise.all(result.children.map((row) => api(`/api/parent/children/${row.student.id}`)));
      setFiles(loaded);
    }).catch(() => undefined);
  }, []);
  return <>{files.map((file) => <section className="panel" key={file.student.id}><div className="panel-head"><div><h2>{file.student.name}</h2><p>{pick('حضور', 'Attendance')} {file.metrics.attendanceRate}%</p></div><Link href={`/parent/children/${file.student.id}`} className="text-link">{pick('فتح الملف', 'Open file')}</Link></div>
    {(file.records || []).slice(0, 4).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{pick('سورة', 'Surah')} {row.surahNumber} · {row.startVerse}-{row.endVerse}</strong><small>{row.teacherNotes || pick('تسميع مسجّل', 'Recorded recitation')}</small></div></div>)}
    {(file.assessments || []).slice(0, 3).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.gradeLabel || `${pick('الدرجة', 'Score')} ${row.score}`}</strong><small>{row.improvement || pick('تقييم منشور', 'Published assessment')}</small></div></div>)}
    {(file.homework || []).slice(0, 3).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{pick('واجب', 'Homework')} · {row.status}</small></div></div>)}
  </section>)}{!children.length && <div className="empty-state">{pick('لا توجد تقارير بعد.', 'No reports yet.')}</div>}</>;
}

function DisciplineBoard() {
  const { pick } = useLocale();
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [studentId, setStudentId] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const [warnings, setWarnings] = useState<any[]>([]);
  const [excuses, setExcuses] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  async function load() {
    const [kids, discipline, excuseData] = await Promise.all([
      api<{ children: ChildRow[] }>('/api/parent/children'),
      api<{ warnings: any[] }>('/api/discipline'),
      api<{ excuses: any[] }>('/api/excuses'),
    ]);
    setChildren(kids.children);
    setStudentId((current) => current || kids.children[0]?.student.id || '');
    setWarnings(discipline.warnings);
    setExcuses(excuseData.excuses);
  }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <>
    {message && <div className="form-message">{message}</div>}
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('تقديم عذر', 'Submit an excuse')}</h2><p>{pick('قدّم العذر قبل موعد الحلقة حتى لا يُحتسب الغياب.', 'Submit the excuse before the circle so the absence is not counted.')}</p></div></div>
      <label className="form-field"><span>{pick('الابن', 'Child')}</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{children.map((row) => <option key={row.student.id} value={row.student.id}>{row.student.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>{pick('تاريخ الحلقة', 'Circle date')}</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="form-field"><span>{pick('سبب العذر', 'Excuse reason')}</span><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/excuses', { method: 'POST', body: JSON.stringify({ studentId, excuseDate: date, reason }) }); setReason(''); await load(); }}>{pick('إرسال العذر', 'Send excuse')}</button>
      <button className="btn btn-secondary" style={{ marginInlineStart: 8 }} onClick={async () => { await api('/api/discipline', { method: 'POST', body: JSON.stringify({ action: 'reenrol', studentId, reason: pick('طلب إعادة قيد بعد الاستبعاد', 'Re-enrolment request after exclusion') }) }); setMessage(pick('تم إرسال طلب إعادة القيد.', 'Re-enrolment request sent.')); }}>{pick('طلب إعادة قيد', 'Request re-enrolment')}</button>
    </section>
    <section className="panel"><div className="panel-head"><div><h2>{pick('الإنذارات', 'Warnings')}</h2></div></div>{warnings.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.title}</strong><small>{row.resolvedAt ? pick('مغلق', 'Closed') : pick('مفتوح', 'Open')} · {row.details}</small></div></div>)}{!warnings.length && <div className="empty-state">{pick('لا توجد إنذارات مسجّلة.', 'No recorded warnings.')}</div>}</section>
    <section className="panel"><div className="panel-head"><div><h2>{pick('طلبات العذر', 'Excuse requests')}</h2></div></div>{excuses.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.status}</strong><small>{row.reason}</small></div></div>)}</section>
  </>;
}

function SupportBoard() {
  const { pick } = useLocale();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [tickets, setTickets] = useState<any[]>([]);
  async function load() { const result = await api<{ tickets: any[] }>('/api/support'); setTickets(result.tickets); }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <>
    <section className="panel">
      <label className="form-field"><span>{pick('نوع الطلب', 'Request type')}</span><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="GENERAL">{pick('استفسار عام', 'General enquiry')}</option><option value="ATTENDANCE_OBJECTION">{pick('اعتراض على حضور', 'Attendance objection')}</option><option value="GRADE_OBJECTION">{pick('اعتراض على درجة', 'Grade objection')}</option><option value="TECHNICAL">{pick('مشكلة تقنية', 'Technical issue')}</option><option value="COMPLAINT">{pick('شكوى', 'Complaint')}</option></select></label>
      <label className="form-field"><span>{pick('العنوان', 'Subject')}</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <label className="form-field"><span>{pick('التفاصيل', 'Details')}</span><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/support', { method: 'POST', body: JSON.stringify({ category, subject, body }) }); setSubject(''); setBody(''); await load(); }}>{pick('إرسال الطلب', 'Send request')}</button>
    </section>
    <section className="panel">{tickets.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.subject}</strong><small>{row.status} · {row.staffReply || row.body}</small></div></div>)}</section>
  </>;
}

function SettingsBoard() {
  const { pick } = useLocale();
  const [children, setChildren] = useState<ChildRow[]>([]);
  useEffect(() => { api<{ children: ChildRow[] }>('/api/parent/children').then((result) => setChildren(result.children)).catch(() => undefined); }, []);
  return <section className="panel"><div className="panel-head"><div><h2>{pick('رموز ربط الأبناء', 'Child link PINs')}</h2><p>{pick('شارك الرقم والرمز مع ولي أمر آخر عند الحاجة، ولا تنشرهما علناً.', 'Share the number and PIN with another parent only when needed, and do not publish them.')}</p></div></div>
    {children.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student.user.fullName}</strong><small>{row.student.studentCode} · {row.student.linkPin}</small></div></div>)}
  </section>;
}

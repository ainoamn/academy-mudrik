'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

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
  const titles: Record<string, [string, string]> = {
    children: ['أبنائي', 'ملفات الأبناء، الربط برمز، والمتابعة اليومية لكل ابن.'],
    wird: ['الورد اليومي', 'تسجيل الورد وتأكيده لكل ابن بشكل مستقل.'],
    schedule: ['جدول الحلقات', 'مواعيد الحلقات بتوقيت مسقط ودخول الفصل من المنصة.'],
    reports: ['التقارير والتقييمات', 'الحضور والتسميع والدرجات المنشورة لكل ابن.'],
    discipline: ['الأعذار والإنذارات', 'تقديم عذر، متابعة الإنذارات، وطلب إعادة القيد.'],
    support: ['الدعم والرسائل', 'اعتراض على حضور أو درجة، وطلب مساعدة من داخل الحساب.'],
    settings: ['إعدادات الحساب', 'بيانات ولي الأمر ورموز ربط الأبناء.'],
  };
  const [title, subtitle] = childId ? ['ملف الابن', 'الحضور والورد والتقييمات والإنذارات في مكان واحد.'] : (titles[section] || ['بوابة ولي الأمر', '']);
  return <DashboardShell role="parent" activePath={childId ? '/parent/children' : `/parent/${section}`} title={title} subtitle={subtitle} userName="ولي الأمر">
    {childId ? <ChildFile id={childId} /> : section === 'children' ? <ChildrenBoard /> : section === 'wird' ? <WirdBoard /> : section === 'schedule' ? <ScheduleBoard /> : section === 'reports' ? <ReportsBoard /> : section === 'discipline' ? <DisciplineBoard /> : section === 'support' ? <SupportBoard /> : <SettingsBoard />}
  </DashboardShell>;
}

function ChildrenBoard() {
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
        <div className="panel-head"><div><h2>إضافة ابن جديد</h2></div></div>
        <label className="form-field"><span>اسم الابن</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn btn-primary" onClick={async () => { await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ fullName: name, consent: true }) }); setName(''); await load(); }}>حفظ وربط الحساب</button>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>ربط ابن مسجّل مسبقاً</h2><p>أدخل رقم الطالب ورمز الربط الظاهر في ملفه.</p></div></div>
        <label className="form-field"><span>رقم الطالب</span><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ST-0001" /></label>
        <label className="form-field"><span>رمز الربط</span><input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="000000" /></label>
        <button className="btn btn-secondary" onClick={async () => { try { await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ mode: 'link', studentCode: code, linkPin: pin }) }); setMessage('تم ربط الابن بنجاح.'); await load(); } catch (err) { setMessage(err instanceof Error ? err.message : 'تعذر الربط.'); } }}>ربط الحساب</button>
      </section>
    </div>
    <section className="panel">
      {children.map((row) => <Link href={`/parent/children/${row.student.id}`} className="child-card" key={row.id}>
        <div className="child-avatar">{row.student.user.fullName.slice(0, 1)}</div>
        <div className="child-info"><strong>{row.student.user.fullName}</strong><small>{row.student.currentLevel?.name || 'بانتظار التسكين'} · {row.student.studentCode} · رمز الربط {row.student.linkPin}</small></div>
        <span className="status-pill">{row.student.academicStatus === 'ACTIVE' ? 'منتظم' : row.student.academicStatus === 'EXCLUDED' ? 'مستبعد' : 'عليه متابعة'}</span>
      </Link>)}
      {!children.length && <div className="empty-state">لا يوجد أبناء مرتبطون بعد.</div>}
    </section>
  </>;
}

function ChildFile({ id }: { id: string }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/parent/children/${id}`).then(setData).catch((err) => setError(err.message)); }, [id]);
  if (error) return <div className="form-message">{error}</div>;
  if (!data) return <div className="empty-state">جارٍ تحميل ملف الابن...</div>;
  const room = data.groups?.[0]?.group?.videoRooms?.[0]?.roomCode;
  return <>
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data.metrics.attendanceRate}%</strong><small>نسبة الحضور</small></div>
      <div className="metric-card"><strong>{data.metrics.wirdToday ? 'مكتمل' : 'بانتظار التسجيل'}</strong><small>ورد اليوم</small></div>
      <div className="metric-card"><strong>{data.metrics.openWarnings}</strong><small>إنذارات مفتوحة</small></div>
    </div>
    <div className="callout"><div><strong>{data.student.name}</strong><p>{data.student.level || 'بدون مستوى معتمد'} · {data.student.code}</p></div>{room && <Link className="btn btn-primary" href={`/classroom/${room}`}>دخول الحلقة</Link>}</div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h2>آخر الحضور</h2></div></div>{(data.attendance || []).slice(0, 6).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.session?.title}</strong><small>{({ PRESENT: 'حاضر', ABSENT: 'غائب', LATE: 'متأخر', EXCUSED: 'بعذر' } as Record<string, string>)[row.status] || row.status}</small></div></div>)}</section>
      <section className="panel"><div className="panel-head"><div><h2>التقييمات المنشورة</h2></div></div>{(data.assessments || []).slice(0, 6).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.gradeLabel || `${row.score || '—'} / ${row.maxScore}`}</strong><small>{row.strengths || row.improvement || 'تقييم منشور'}</small></div></div>)}</section>
    </div>
    <section className="panel"><div className="panel-head"><div><h2>الورد الأخير</h2></div></div>{(data.wird || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{String(row.wirdDate).slice(0, 10)}</strong><small>{row.newPortion || row.revisionPortion || row.recitationPortion}</small></div>{!row.parentConfirmedAt && <button className="action-btn" onClick={async () => { await api('/api/wird', { method: 'PATCH', body: JSON.stringify({ studentId: id, wirdId: row.id }) }); const next = await api(`/api/parent/children/${id}`); setData(next); }}>تأكيد الورد</button>}</div>)}</section>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h2>الواجبات</h2></div></div>{(data.homework || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{({ ASSIGNED: 'بانتظار التسليم', SUBMITTED: 'مُسلَّم', REVIEWED: 'مراجع', LATE: 'متأخر' } as Record<string, string>)[row.status] || row.status}</small></div>{row.status === 'ASSIGNED' && <button className="action-btn" onClick={async () => { await api('/api/homework', { method: 'PATCH', body: JSON.stringify({ id: row.id }) }); const next = await api(`/api/parent/children/${id}`); setData(next); }}>تسليم</button>}</div>)}</section>
      <section className="panel"><div className="panel-head"><div><h2>الشهادات</h2></div></div>{(data.certificates || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.verificationCode}</small></div><a className="action-btn" href={`/verify/${row.verificationCode}`}>تحقق</a></div>)}</section>
    </div>
  </>;
}

function WirdBoard() {
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [studentId, setStudentId] = useState('');
  const [newPortion, setNewPortion] = useState('');
  const [revisionPortion, setRevision] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => { api<{ children: ChildRow[] }>('/api/parent/children').then((result) => { setChildren(result.children); setStudentId(result.children[0]?.student.id || ''); }).catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <label className="form-field"><span>الابن</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{children.map((row) => <option key={row.student.id} value={row.student.id}>{row.student.user.fullName}</option>)}</select></label>
    <label className="form-field"><span>الحفظ الجديد</span><input value={newPortion} onChange={(e) => setNewPortion(e.target.value)} /></label>
    <label className="form-field"><span>المراجعة</span><input value={revisionPortion} onChange={(e) => setRevision(e.target.value)} /></label>
    <button className="btn btn-primary" onClick={async () => { try { await api('/api/wird', { method: 'POST', body: JSON.stringify({ studentId, newPortion, revisionPortion }) }); setMessage('تم تسجيل الورد وتأكيده.'); } catch (err) { setMessage(err instanceof Error ? err.message : 'تعذر التسجيل.'); } }}>تسجيل ورد اليوم</button>
  </section>;
}

function ScheduleBoard() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/dashboard').then(setData).catch(() => undefined); }, []);
  return <section className="panel schedule-list">
    {(data?.children || []).flatMap((child: any) => (child.schedules || []).map((item: any, index: number) => <div className="schedule-item" key={`${child.id}-${index}`}>
      <div className="schedule-time">{item.startTime}<small> {Number(item.startTime.split(':')[0]) < 12 ? 'ص' : 'م'}</small></div>
      <div className="schedule-line" />
      <div className="schedule-info"><strong>{child.name} · {item.group}</strong><small>{DAYS[item.dayOfWeek]}</small></div>
      {item.roomCode && <Link className="btn btn-primary" href={`/classroom/${item.roomCode}`}>دخول</Link>}
    </div>))}
    {!data?.children?.some((child: any) => child.schedules?.length) && <div className="empty-state">لا توجد مواعيد حلقات بعد.</div>}
  </section>;
}

function ReportsBoard() {
  const [children, setChildren] = useState<ChildRow[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  useEffect(() => {
    api<{ children: ChildRow[] }>('/api/parent/children').then(async (result) => {
      setChildren(result.children);
      const loaded = await Promise.all(result.children.map((row) => api(`/api/parent/children/${row.student.id}`)));
      setFiles(loaded);
    }).catch(() => undefined);
  }, []);
  return <>{files.map((file) => <section className="panel" key={file.student.id}><div className="panel-head"><div><h2>{file.student.name}</h2><p>حضور {file.metrics.attendanceRate}%</p></div><Link href={`/parent/children/${file.student.id}`} className="text-link">فتح الملف</Link></div>
    {(file.records || []).slice(0, 4).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>سورة {row.surahNumber} · {row.startVerse}-{row.endVerse}</strong><small>{row.teacherNotes || 'تسميع مسجّل'}</small></div></div>)}
    {(file.assessments || []).slice(0, 3).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.gradeLabel || `الدرجة ${row.score}`}</strong><small>{row.improvement || 'تقييم منشور'}</small></div></div>)}
    {(file.homework || []).slice(0, 3).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>واجب · {row.status}</small></div></div>)}
  </section>)}{!children.length && <div className="empty-state">لا توجد تقارير بعد.</div>}</>;
}

function DisciplineBoard() {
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
      <div className="panel-head"><div><h2>تقديم عذر</h2><p>قدّم العذر قبل موعد الحلقة حتى لا يُحتسب الغياب.</p></div></div>
      <label className="form-field"><span>الابن</span><select value={studentId} onChange={(e) => setStudentId(e.target.value)}>{children.map((row) => <option key={row.student.id} value={row.student.id}>{row.student.user.fullName}</option>)}</select></label>
      <label className="form-field"><span>تاريخ الحلقة</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="form-field"><span>سبب العذر</span><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/excuses', { method: 'POST', body: JSON.stringify({ studentId, excuseDate: date, reason }) }); setReason(''); await load(); }}>إرسال العذر</button>
      <button className="btn btn-secondary" style={{ marginRight: 8 }} onClick={async () => { await api('/api/discipline', { method: 'POST', body: JSON.stringify({ action: 'reenrol', studentId, reason: 'طلب إعادة قيد بعد الاستبعاد' }) }); setMessage('تم إرسال طلب إعادة القيد.'); }}>طلب إعادة قيد</button>
    </section>
    <section className="panel"><div className="panel-head"><div><h2>الإنذارات</h2></div></div>{warnings.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.title}</strong><small>{row.resolvedAt ? 'مغلق' : 'مفتوح'} · {row.details}</small></div></div>)}{!warnings.length && <div className="empty-state">لا توجد إنذارات مسجّلة.</div>}</section>
    <section className="panel"><div className="panel-head"><div><h2>طلبات العذر</h2></div></div>{excuses.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.status}</strong><small>{row.reason}</small></div></div>)}</section>
  </>;
}

function SupportBoard() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [tickets, setTickets] = useState<any[]>([]);
  async function load() { const result = await api<{ tickets: any[] }>('/api/support'); setTickets(result.tickets); }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <>
    <section className="panel">
      <label className="form-field"><span>نوع الطلب</span><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="GENERAL">استفسار عام</option><option value="ATTENDANCE_OBJECTION">اعتراض على حضور</option><option value="GRADE_OBJECTION">اعتراض على درجة</option><option value="TECHNICAL">مشكلة تقنية</option><option value="COMPLAINT">شكوى</option></select></label>
      <label className="form-field"><span>العنوان</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <label className="form-field"><span>التفاصيل</span><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/support', { method: 'POST', body: JSON.stringify({ category, subject, body }) }); setSubject(''); setBody(''); await load(); }}>إرسال الطلب</button>
    </section>
    <section className="panel">{tickets.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.subject}</strong><small>{row.status} · {row.staffReply || row.body}</small></div></div>)}</section>
  </>;
}

function SettingsBoard() {
  const [children, setChildren] = useState<ChildRow[]>([]);
  useEffect(() => { api<{ children: ChildRow[] }>('/api/parent/children').then((result) => setChildren(result.children)).catch(() => undefined); }, []);
  return <section className="panel"><div className="panel-head"><div><h2>رموز ربط الأبناء</h2><p>شارك الرقم والرمز مع ولي أمر آخر عند الحاجة، ولا تنشرهما علناً.</p></div></div>
    {children.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student.user.fullName}</strong><small>{row.student.studentCode} · {row.student.linkPin}</small></div></div>)}
  </section>;
}

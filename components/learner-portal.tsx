'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

export function LearnerPortal({ section }: { section: string }) {
  const titles: Record<string, [string, string]> = {
    wird: ['الورد اليومي', 'سجّل حفظك ومراجعتك اليوم، مع رفيق التسميع إن كانت حلقتك تعتمده.'],
    companion: ['رفيق التسميع', 'اختر رفيقاً من حلقتك للتدريب اليومي.'],
    discipline: ['الأعذار والإنذارات', 'قدّم عذراً قبل الحلقة وتابع أي إنذار مفتوح.'],
    support: ['الدعم والرسائل', 'أرسل اعتراضاً أو استفساراً من داخل حسابك.'],
    settings: ['إعدادات الحساب', 'رقم الطالب ورمز الربط الخاص بولي الأمر.'],
    plan: ['خطة الحفظ والمراجعة', 'الخطة الأسبوعية المعتمدة لك.'],
  };
  const [title, subtitle] = titles[section] || ['مساحة الطالب', ''];
  return <DashboardShell role="student" activePath={`/student/${section}`} title={title} subtitle={subtitle} userName="الطالب">
    {section === 'wird' ? <WirdForm /> : section === 'companion' ? <CompanionForm /> : section === 'discipline' ? <StudentDiscipline /> : section === 'support' ? <StudentSupport /> : section === 'settings' ? <StudentSettings /> : <StudentPlan />}
  </DashboardShell>;
}

function WirdForm() {
  const [data, setData] = useState<any>(null);
  const [newPortion, setNew] = useState('');
  const [revisionPortion, setRevision] = useState('');
  const [message, setMessage] = useState('');
  const [excused, setExcused] = useState(false);
  async function load() { setData(await api('/api/wird')); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <p>رفيق التسميع الحالي: {data?.pair?.companion?.user?.fullName || 'لم يُختر بعد'}</p>
    <label className="form-field"><span>الحفظ الجديد</span><input value={newPortion} onChange={(e) => setNew(e.target.value)} /></label>
    <label className="form-field"><span>المراجعة</span><input value={revisionPortion} onChange={(e) => setRevision(e.target.value)} /></label>
    {data?.pair && <label className="form-field"><span><input type="checkbox" checked={excused} onChange={(e) => setExcused(e.target.checked)} /> غياب الرفيق بعذر</span></label>}
    <button className="btn btn-primary" onClick={async () => { try { await api('/api/wird', { method: 'POST', body: JSON.stringify({ newPortion, revisionPortion, companionStudentId: data?.pair?.companionId, companionAbsentExcused: excused }) }); setMessage('تم تسجيل ورد اليوم.'); await load(); } catch (err) { setMessage(err instanceof Error ? err.message : 'تعذر التسجيل.'); } }}>تسجيل التمام</button>
    {(data?.records || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{String(row.wirdDate).slice(0, 10)}</strong><small>{row.newPortion || row.revisionPortion}</small></div></div>)}
  </section>;
}

function CompanionForm() {
  const [data, setData] = useState<any>(null);
  const [companionId, setCompanionId] = useState('');
  const [message, setMessage] = useState('');
  async function load() { const result = await api<any>('/api/companions'); setData(result); setCompanionId(result.pair?.companionId || result.classmates?.[0]?.id || ''); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <p>الحلقة: {data?.groupName || 'غير مسكن بعد'}</p>
    <label className="form-field"><span>اختر الرفيق</span><select value={companionId} onChange={(e) => setCompanionId(e.target.value)}>{(data?.classmates || []).map((row: any) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
    <button className="btn btn-primary" onClick={async () => { await api('/api/companions', { method: 'POST', body: JSON.stringify({ companionId }) }); setMessage('تم حفظ رفيق التسميع.'); await load(); }}>حفظ الرفيق</button>
  </section>;
}

function StudentDiscipline() {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const [warnings, setWarnings] = useState<any[]>([]);
  async function load() { const result = await api<{ warnings: any[] }>('/api/discipline'); setWarnings(result.warnings); }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <>
    <section className="panel">
      <label className="form-field"><span>تاريخ الحلقة</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="form-field"><span>سبب العذر</span><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/excuses', { method: 'POST', body: JSON.stringify({ excuseDate: date, reason }) }); setReason(''); }}>إرسال العذر</button>
    </section>
    <section className="panel">{warnings.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.details}</small></div></div>)}</section>
  </>;
}

function StudentSupport() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  return <section className="panel">
    <label className="form-field"><span>العنوان</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
    <label className="form-field"><span>التفاصيل</span><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} /></label>
    <button className="btn btn-primary" onClick={async () => { await api('/api/support', { method: 'POST', body: JSON.stringify({ subject, body, category: 'GENERAL' }) }); setSubject(''); setBody(''); }}>إرسال</button>
  </section>;
}

function StudentSettings() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/students/me').then(setData).catch(() => undefined); }, []);
  return <section className="panel"><div className="list-row"><div className="list-copy"><strong>رقم الطالب</strong><small>{data?.student?.code}</small></div></div><div className="list-row"><div className="list-copy"><strong>رمز الربط لولي الأمر</strong><small>{data?.student?.linkPin}</small></div></div></section>;
}

function StudentPlan() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/students/me').then(setData).catch(() => undefined); }, []);
  return <section className="panel"><div className="list-row"><div className="list-copy"><strong>الحفظ الجديد</strong><small>{data?.plan?.newTarget || 'لا توجد خطة'}</small></div></div><div className="list-row"><div className="list-copy"><strong>المراجعة</strong><small>{data?.plan?.revisionTarget || '—'}</small></div></div></section>;
}

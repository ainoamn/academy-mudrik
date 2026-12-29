'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

export function LearnerPortal({ section }: { section: string }) {
  const { pick } = useLocale();
  const titles: Record<string, [string, string]> = {
    wird: [pick('الورد اليومي', 'Daily wird'), pick('سجّل حفظك ومراجعتك اليوم، مع رفيق التسميع إن كانت حلقتك تعتمده.', 'Record today’s memorisation and review, with a recitation partner if your circle uses one.')],
    companion: [pick('رفيق التسميع', 'Recitation partner'), pick('اختر رفيقاً من حلقتك للتدريب اليومي.', 'Choose a partner from your circle for daily practice.')],
    discipline: [pick('الأعذار والإنذارات', 'Excuses and warnings'), pick('قدّم عذراً قبل الحلقة وتابع أي إنذار مفتوح.', 'Submit an excuse before the circle and follow any open warning.')],
    support: [pick('الدعم والرسائل', 'Support and messages'), pick('أرسل اعتراضاً أو استفساراً من داخل حسابك.', 'Send an objection or enquiry from your account.')],
    settings: [pick('إعدادات الحساب', 'Account settings'), pick('رقم الطالب ورمز الربط الخاص بولي الأمر.', 'Student number and the parent link PIN.')],
    plan: [pick('خطة الحفظ والمراجعة', 'Memorisation and review plan'), pick('الخطة الأسبوعية المعتمدة لك.', 'Your approved weekly plan.')],
  };
  const [title, subtitle] = titles[section] || [pick('مساحة الطالب', 'Student space'), ''];
  return <DashboardShell role="student" activePath={`/student/${section}`} title={title} subtitle={subtitle} userName={pick('الطالب', 'Student')}>
    {section === 'wird' ? <WirdForm /> : section === 'companion' ? <CompanionForm /> : section === 'discipline' ? <StudentDiscipline /> : section === 'support' ? <StudentSupport /> : section === 'settings' ? <StudentSettings /> : <StudentPlan />}
  </DashboardShell>;
}

function WirdForm() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  const [newPortion, setNew] = useState('');
  const [revisionPortion, setRevision] = useState('');
  const [message, setMessage] = useState('');
  const [excused, setExcused] = useState(false);
  async function load() { setData(await api('/api/wird')); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <p>{pick('رفيق التسميع الحالي: ', 'Current recitation partner: ')}{data?.pair?.companion?.user?.fullName || pick('لم يُختر بعد', 'Not chosen yet')}</p>
    <label className="form-field"><span>{pick('الحفظ الجديد', 'New memorisation')}</span><input value={newPortion} onChange={(e) => setNew(e.target.value)} /></label>
    <label className="form-field"><span>{pick('المراجعة', 'Review')}</span><input value={revisionPortion} onChange={(e) => setRevision(e.target.value)} /></label>
    {data?.pair && <label className="form-field"><span><input type="checkbox" checked={excused} onChange={(e) => setExcused(e.target.checked)} /> {pick('غياب الرفيق بعذر', 'Partner absent with an excuse')}</span></label>}
    <button className="btn btn-primary" onClick={async () => { try { await api('/api/wird', { method: 'POST', body: JSON.stringify({ newPortion, revisionPortion, companionStudentId: data?.pair?.companionId, companionAbsentExcused: excused }) }); setMessage(pick('تم تسجيل ورد اليوم.', 'Today’s wird recorded.')); await load(); } catch (err) { setMessage(err instanceof Error ? err.message : pick('تعذر التسجيل.', 'Could not record wird.')); } }}>{pick('تسجيل التمام', 'Record completion')}</button>
    {(data?.records || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{String(row.wirdDate).slice(0, 10)}</strong><small>{row.newPortion || row.revisionPortion}</small></div></div>)}
  </section>;
}

function CompanionForm() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  const [companionId, setCompanionId] = useState('');
  const [message, setMessage] = useState('');
  async function load() { const result = await api<any>('/api/companions'); setData(result); setCompanionId(result.pair?.companionId || result.classmates?.[0]?.id || ''); }
  useEffect(() => { load().catch((err) => setMessage(err.message)); }, []);
  return <section className="panel">
    {message && <div className="form-message">{message}</div>}
    <p>{pick('الحلقة: ', 'Circle: ')}{data?.groupName || pick('غير مسكن بعد', 'Not placed yet')}</p>
    <label className="form-field"><span>{pick('اختر الرفيق', 'Choose a partner')}</span><select value={companionId} onChange={(e) => setCompanionId(e.target.value)}>{(data?.classmates || []).map((row: any) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
    <button className="btn btn-primary" onClick={async () => { await api('/api/companions', { method: 'POST', body: JSON.stringify({ companionId }) }); setMessage(pick('تم حفظ رفيق التسميع.', 'Recitation partner saved.')); await load(); }}>{pick('حفظ الرفيق', 'Save partner')}</button>
  </section>;
}

function StudentDiscipline() {
  const { pick } = useLocale();
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const [warnings, setWarnings] = useState<any[]>([]);
  async function load() { const result = await api<{ warnings: any[] }>('/api/discipline'); setWarnings(result.warnings); }
  useEffect(() => { load().catch(() => undefined); }, []);
  return <>
    <section className="panel">
      <label className="form-field"><span>{pick('تاريخ الحلقة', 'Circle date')}</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="form-field"><span>{pick('سبب العذر', 'Excuse reason')}</span><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} /></label>
      <button className="btn btn-primary" onClick={async () => { await api('/api/excuses', { method: 'POST', body: JSON.stringify({ excuseDate: date, reason }) }); setReason(''); }}>{pick('إرسال العذر', 'Send excuse')}</button>
    </section>
    <section className="panel">{warnings.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.details}</small></div></div>)}</section>
  </>;
}

function StudentSupport() {
  const { pick } = useLocale();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  return <section className="panel">
    <label className="form-field"><span>{pick('العنوان', 'Subject')}</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
    <label className="form-field"><span>{pick('التفاصيل', 'Details')}</span><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} /></label>
    <button className="btn btn-primary" onClick={async () => { await api('/api/support', { method: 'POST', body: JSON.stringify({ subject, body, category: 'GENERAL' }) }); setSubject(''); setBody(''); }}>{pick('إرسال', 'Send')}</button>
  </section>;
}

function StudentSettings() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/students/me').then(setData).catch(() => undefined); }, []);
  return <section className="panel"><div className="list-row"><div className="list-copy"><strong>{pick('رقم الطالب', 'Student number')}</strong><small>{data?.student?.code}</small></div></div><div className="list-row"><div className="list-copy"><strong>{pick('رمز الربط لولي الأمر', 'Parent link PIN')}</strong><small>{data?.student?.linkPin}</small></div></div></section>;
}

function StudentPlan() {
  const { pick } = useLocale();
  const [data, setData] = useState<any>(null);
  useEffect(() => { api('/api/students/me').then(setData).catch(() => undefined); }, []);
  return <section className="panel"><div className="list-row"><div className="list-copy"><strong>{pick('الحفظ الجديد', 'New memorisation')}</strong><small>{data?.plan?.newTarget || pick('لا توجد خطة', 'No plan')}</small></div></div><div className="list-row"><div className="list-copy"><strong>{pick('المراجعة', 'Review')}</strong><small>{data?.plan?.revisionTarget || '—'}</small></div></div></section>;
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { formatPortion } from '@/lib/surahs';
import { formatSchedule } from '@/lib/muscat';

export function StudentGroupDetail({ groupId }: { groupId: string }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/groups/${groupId}`).then(setData).catch((err) => setError(err.message)); }, [groupId]);
  const group = data?.group;
  const room = group?.videoRooms?.[0]?.roomCode;
  return <DashboardShell role="student" activePath="/student/my-groups" title={group?.name || 'تفاصيل الحلقة'} subtitle="التسميع والواجبات والحضور والمواعيد داخل الحلقة." userName="الطالب">
    {error && <div className="form-message">{error}</div>}
    {!data && !error && <div className="empty-state">جارٍ تحميل الحلقة...</div>}
    {group && <>
      <div className="callout"><div><strong>{group.teacher?.fullName}</strong><p>{group.learningLevel?.name || group.program?.name} · {group.enrollments?.length || 0} طلاب</p></div>{room && <Link className="btn btn-primary" href={`/classroom/${room}`}>دخول الفصل</Link>}</div>
      <div className="dashboard-grid">
        <section className="panel"><div className="panel-head"><div><h2>المواعيد</h2></div></div>{(group.schedules || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{formatSchedule(row.dayOfWeek, row.startTime)}</strong><small>{row.durationMinutes} دقيقة</small></div></div>)}</section>
        <section className="panel"><div className="panel-head"><div><h2>آخر التسميع</h2></div></div>{(data.records || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{formatPortion(row.surahNumber, row.startVerse, row.endVerse)}</strong><small>{row.teacherNotes || row.recordType}</small></div></div>)}{!data.records?.length && <div className="empty-state">لا يوجد تسميع مسجّل بعد.</div>}</section>
      </div>
      <div className="dashboard-grid">
        <section className="panel"><div className="panel-head"><div><h2>الواجبات</h2></div><Link href="/student/homework" className="text-link">كل الواجبات</Link></div>{(data.homework || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{({ ASSIGNED: 'بانتظار التسليم', SUBMITTED: 'مُسلَّم', REVIEWED: 'مراجع', LATE: 'متأخر' } as Record<string, string>)[row.status] || row.status}{row.reviewNotes ? ` · ${row.reviewNotes}` : ''}</small></div></div>)}</section>
        <section className="panel"><div className="panel-head"><div><h2>الحضور</h2></div></div>{(data.attendance || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.session?.title}</strong><small>{({ PRESENT: 'حاضر', ABSENT: 'غائب', LATE: 'متأخر', EXCUSED: 'بعذر' } as Record<string, string>)[row.status] || row.status}</small></div></div>)}</section>
      </div>
      <section className="panel"><div className="panel-head"><div><h2>التنبيهات والتقييمات</h2></div></div>
        {(data.warnings || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.details}</small></div></div>)}
        {(data.assessments || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.gradeLabel || `الدرجة ${row.score}`}</strong><small>{row.strengths || row.improvement || 'تقييم منشور'}</small></div></div>)}
      </section>
    </>}
  </DashboardShell>;
}

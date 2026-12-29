'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { formatPortion } from '@/lib/surahs';
import { formatSchedule } from '@/lib/muscat';
import { useLocale } from './locale-provider';
import { attendanceLabel, homeworkLabel } from '@/lib/i18n/labels';

export function StudentGroupDetail({ groupId }: { groupId: string }) {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/groups/${groupId}`).then(setData).catch((err) => setError(err.message)); }, [groupId]);
  const group = data?.group;
  const room = group?.videoRooms?.[0]?.roomCode;
  return <DashboardShell role="student" activePath="/student/my-groups" title={group?.name || pick('تفاصيل الحلقة', 'Circle details')} subtitle={pick('التسميع والواجبات والحضور والمواعيد داخل الحلقة.', 'Recitation, homework, attendance, and times inside the circle.')} userName={pick('الطالب', 'Student')}>
    {error && <div className="form-message">{error}</div>}
    {!data && !error && <div className="empty-state">{pick('جارٍ تحميل الحلقة...', 'Loading the circle...')}</div>}
    {group && <>
      <div className="callout"><div><strong>{group.teacher?.fullName}</strong><p>{group.learningLevel?.name || group.program?.name} · {group.enrollments?.length || 0} {pick('طلاب', 'students')}</p></div>{room && <Link className="btn btn-primary" href={`/classroom/${room}`}>{pick('دخول الفصل', 'Enter classroom')}</Link>}</div>
      <div className="dashboard-grid">
        <section className="panel"><div className="panel-head"><div><h2>{pick('المواعيد', 'Times')}</h2></div></div>{(group.schedules || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{formatSchedule(row.dayOfWeek, row.startTime, locale)}</strong><small>{row.durationMinutes} {pick('دقيقة', 'minutes')}</small></div></div>)}</section>
        <section className="panel"><div className="panel-head"><div><h2>{pick('آخر التسميع', 'Latest recitation')}</h2></div></div>{(data.records || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{formatPortion(row.surahNumber, row.startVerse, row.endVerse, locale)}</strong><small>{row.teacherNotes || row.recordType}</small></div></div>)}{!data.records?.length && <div className="empty-state">{pick('لا يوجد تسميع مسجّل بعد.', 'No recitation recorded yet.')}</div>}</section>
      </div>
      <div className="dashboard-grid">
        <section className="panel"><div className="panel-head"><div><h2>{pick('الواجبات', 'Homework')}</h2></div><Link href="/student/homework" className="text-link">{pick('كل الواجبات', 'All homework')}</Link></div>{(data.homework || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{homeworkLabel(row.status, en)}{row.reviewNotes ? ` · ${row.reviewNotes}` : ''}</small></div></div>)}</section>
        <section className="panel"><div className="panel-head"><div><h2>{pick('الحضور', 'Attendance')}</h2></div></div>{(data.attendance || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.session?.title}</strong><small>{attendanceLabel(row.status, en)}</small></div></div>)}</section>
      </div>
      <section className="panel"><div className="panel-head"><div><h2>{pick('التنبيهات والتقييمات', 'Alerts and assessments')}</h2></div></div>
        {(data.warnings || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.details}</small></div></div>)}
        {(data.assessments || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.gradeLabel || `${pick('الدرجة', 'Score')} ${row.score}`}</strong><small>{row.strengths || row.improvement || pick('تقييم منشور', 'Published assessment')}</small></div></div>)}
      </section>
    </>}
  </DashboardShell>;
}

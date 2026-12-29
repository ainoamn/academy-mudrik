'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, Users, Video, UserRound, ClipboardCheck, AlertTriangle } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { formatPortion } from '@/lib/surahs';
import { formatSchedule } from '@/lib/muscat';
import { useLocale } from './locale-provider';
import { attendanceLabel } from '@/lib/i18n/labels';

type StudentMe = {
  student: { name: string };
  lastRecord: { surahNumber: number; startVerse: number; endVerse: number; recordedAt: string } | null;
  homework: { id: string; title: string; status: string; dueAt: string | null }[];
  attendance: { id: string; status: string; session?: { title: string } | null }[];
  warnings: { id: string; title: string; details: string | null }[];
  groups: { group: { id: string; name: string; teacher: { fullName: string }; learningLevel: { name: string } | null; enrollments: unknown[]; schedules: { dayOfWeek: number; startTime: string }[]; videoRooms: { roomCode: string }[] } }[];
};

export function StudentGroups() {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<StudentMe | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<StudentMe>('/api/students/me').then(setData).catch((err) => setError(err.message)); }, []);
  const groups = data?.groups ?? [];
  const firstRoom = groups[0]?.group.videoRooms[0]?.roomCode;
  const pendingHomework = (data?.homework || []).filter((row) => row.status === 'ASSIGNED' || row.status === 'LATE');
  const lastAttendance = data?.attendance?.[0];
  return <DashboardShell role="student" activePath="/student/my-groups" title={pick('مجموعاتي التعليمية', 'My learning groups')} subtitle={pick('آخر تسميع، الواجبات، الحضور، المواعيد، والتنبيهات لكل حلقة.', 'Latest recitation, homework, attendance, times, and alerts for each circle.')} userName={data?.student.name || pick('الطالب', 'Student')}>
    {error && <div className="form-message">{error}</div>}
    {firstRoom && <div className="callout"><div><strong>{pick('موعدك القادم: ', 'Your next session: ')}{groups[0].group.name}</strong><p>{groups[0].group.schedules[0] ? formatSchedule(groups[0].group.schedules[0].dayOfWeek, groups[0].group.schedules[0].startTime, locale) : pick('راجع جدول الحلقة', 'Check the circle schedule')}</p></div><Link className="btn btn-primary" href={`/classroom/${firstRoom}`}><Video size={15} /> {pick('الانضمام للحصة', 'Join the session')}</Link></div>}
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data?.lastRecord ? formatPortion(data.lastRecord.surahNumber, data.lastRecord.startVerse, data.lastRecord.endVerse, locale) : pick('لا يوجد بعد', 'None yet')}</strong><small>{pick('آخر تسميع', 'Latest recitation')}</small></div>
      <div className="metric-card"><strong>{pendingHomework.length}</strong><small>{pick('واجبات بانتظار التسليم', 'Homework awaiting submission')}</small></div>
      <div className="metric-card"><strong>{attendanceLabel(lastAttendance?.status || '', en) || '—'}</strong><small>{pick('آخر حضور', 'Latest attendance')}</small></div>
      <div className="metric-card"><strong>{data?.warnings?.length ?? 0}</strong><small>{pick('تنبيهات مفتوحة', 'Open alerts')}</small></div>
    </div>
    <div className="group-grid">
      {groups.map(({ group }) => <article className="group-card" key={group.id}>
        <div className="group-card-top"><span className="group-symbol"><BookOpen size={20} /></span><span className="status-pill">{pick('نشطة', 'Active')}</span></div>
        <h3>{group.name}</h3><p>{group.learningLevel?.name}</p>
        <div className="group-meta"><span><UserRound size={12} /> {group.teacher.fullName}</span><span><Users size={12} /> {group.enrollments.length} {pick('طلاب', 'students')}</span></div>
        {group.schedules.map((s) => <div className="list-row" key={`${s.dayOfWeek}-${s.startTime}`}><span className="list-icon"><CalendarDays size={15} /></span><div className="list-copy"><strong>{formatSchedule(s.dayOfWeek, s.startTime, locale)}</strong><small>{pick('بتوقيت مسقط', 'Muscat time')}</small></div></div>)}
        <div className="list-row"><span className="list-icon"><ClipboardCheck size={15} /></span><div className="list-copy"><strong>{pendingHomework[0]?.title || pick('لا واجب معلّق', 'No pending homework')}</strong><small>{pick('الواجب الحالي', 'Current homework')}</small></div></div>
        {(data?.warnings || []).slice(0, 1).map((row) => <div className="list-row" key={row.id}><span className="list-icon"><AlertTriangle size={15} /></span><div className="list-copy"><strong>{row.title}</strong><small>{row.details}</small></div></div>)}
        <div className="group-footer">
          <Link className="action-btn" href={`/student/my-groups/${group.id}`}>{pick('تفاصيل الحلقة', 'Circle details')}</Link>
          {group.videoRooms[0] && <Link className="action-btn" href={`/classroom/${group.videoRooms[0].roomCode}`}>{pick('دخول الفصل', 'Enter classroom')}</Link>}
        </div>
      </article>)}
      {!groups.length && !error && <div className="empty-state">{pick('لا توجد مجموعات مسندة حالياً.', 'No groups assigned yet.')}</div>}
    </div>
  </DashboardShell>;
}

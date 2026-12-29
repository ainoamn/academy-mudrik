'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, Users, Video, UserRound, ClipboardCheck, AlertTriangle } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { formatPortion } from '@/lib/surahs';
import { formatSchedule } from '@/lib/muscat';

type StudentMe = {
  student: { name: string };
  lastRecord: { surahNumber: number; startVerse: number; endVerse: number; recordedAt: string } | null;
  homework: { id: string; title: string; status: string; dueAt: string | null }[];
  attendance: { id: string; status: string; session?: { title: string } | null }[];
  warnings: { id: string; title: string; details: string | null }[];
  groups: { group: { id: string; name: string; teacher: { fullName: string }; learningLevel: { name: string } | null; enrollments: unknown[]; schedules: { dayOfWeek: number; startTime: string }[]; videoRooms: { roomCode: string }[] } }[];
};

export function StudentGroups() {
  const [data, setData] = useState<StudentMe | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<StudentMe>('/api/students/me').then(setData).catch((err) => setError(err.message)); }, []);
  const groups = data?.groups ?? [];
  const firstRoom = groups[0]?.group.videoRooms[0]?.roomCode;
  const pendingHomework = (data?.homework || []).filter((row) => row.status === 'ASSIGNED' || row.status === 'LATE');
  const lastAttendance = data?.attendance?.[0];
  return <DashboardShell role="student" activePath="/student/my-groups" title="مجموعاتي التعليمية" subtitle="آخر تسميع، الواجبات، الحضور، المواعيد، والتنبيهات لكل حلقة." userName={data?.student.name || 'الطالب'}>
    {error && <div className="form-message">{error}</div>}
    {firstRoom && <div className="callout"><div><strong>موعدك القادم: {groups[0].group.name}</strong><p>{groups[0].group.schedules[0] ? formatSchedule(groups[0].group.schedules[0].dayOfWeek, groups[0].group.schedules[0].startTime) : 'راجع جدول الحلقة'}</p></div><Link className="btn btn-primary" href={`/classroom/${firstRoom}`}><Video size={15} /> الانضمام للحصة</Link></div>}
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data?.lastRecord ? formatPortion(data.lastRecord.surahNumber, data.lastRecord.startVerse, data.lastRecord.endVerse) : 'لا يوجد بعد'}</strong><small>آخر تسميع</small></div>
      <div className="metric-card"><strong>{pendingHomework.length}</strong><small>واجبات بانتظار التسليم</small></div>
      <div className="metric-card"><strong>{({ PRESENT: 'حاضر', ABSENT: 'غائب', LATE: 'متأخر', EXCUSED: 'بعذر' } as Record<string, string>)[lastAttendance?.status || ''] || '—'}</strong><small>آخر حضور</small></div>
      <div className="metric-card"><strong>{data?.warnings?.length ?? 0}</strong><small>تنبيهات مفتوحة</small></div>
    </div>
    <div className="group-grid">
      {groups.map(({ group }) => <article className="group-card" key={group.id}>
        <div className="group-card-top"><span className="group-symbol"><BookOpen size={20} /></span><span className="status-pill">نشطة</span></div>
        <h3>{group.name}</h3><p>{group.learningLevel?.name}</p>
        <div className="group-meta"><span><UserRound size={12} /> {group.teacher.fullName}</span><span><Users size={12} /> {group.enrollments.length} طلاب</span></div>
        {group.schedules.map((s) => <div className="list-row" key={`${s.dayOfWeek}-${s.startTime}`}><span className="list-icon"><CalendarDays size={15} /></span><div className="list-copy"><strong>{formatSchedule(s.dayOfWeek, s.startTime)}</strong><small>بتوقيت مسقط</small></div></div>)}
        <div className="list-row"><span className="list-icon"><ClipboardCheck size={15} /></span><div className="list-copy"><strong>{pendingHomework[0]?.title || 'لا واجب معلّق'}</strong><small>الواجب الحالي</small></div></div>
        {(data?.warnings || []).slice(0, 1).map((row) => <div className="list-row" key={row.id}><span className="list-icon"><AlertTriangle size={15} /></span><div className="list-copy"><strong>{row.title}</strong><small>{row.details}</small></div></div>)}
        <div className="group-footer">
          <Link className="action-btn" href={`/student/my-groups/${group.id}`}>تفاصيل الحلقة</Link>
          {group.videoRooms[0] && <Link className="action-btn" href={`/classroom/${group.videoRooms[0].roomCode}`}>دخول الفصل</Link>}
        </div>
      </article>)}
      {!groups.length && !error && <div className="empty-state">لا توجد مجموعات مسندة حالياً.</div>}
    </div>
  </DashboardShell>;
}

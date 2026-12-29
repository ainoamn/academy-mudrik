'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, Users, Video, UserRound } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

type StudentMe = {
  student: { name: string };
  groups: { group: { id: string; name: string; teacher: { fullName: string }; learningLevel: { name: string } | null; enrollments: unknown[]; schedules: { dayOfWeek: number; startTime: string }[]; videoRooms: { roomCode: string }[] } }[];
};

const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function StudentGroups() {
  const [data, setData] = useState<StudentMe | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<StudentMe>('/api/students/me').then(setData).catch((err) => setError(err.message)); }, []);
  const groups = data?.groups ?? [];
  const firstRoom = groups[0]?.group.videoRooms[0]?.roomCode;
  return <DashboardShell role="student" activePath="/student/my-groups" title="مجموعاتي التعليمية" subtitle="جميع الحلقات والبرامج التي التحقت بها ومواعيدها وتقدمك فيها." userName={data?.student.name || 'الطالب'}>
    {error && <div className="form-message">{error}</div>}
    {firstRoom && <div className="callout"><div><strong>موعدك القادم: {groups[0].group.name}</strong></div><Link className="btn btn-primary" href={`/classroom/${firstRoom}`}><Video size={15} /> الانضمام للحصة</Link></div>}
    <div className="group-grid">
      {groups.map(({ group }) => <article className="group-card" key={group.id}>
        <div className="group-card-top"><span className="group-symbol"><BookOpen size={20} /></span><span className="status-pill">نشطة</span></div>
        <h3>{group.name}</h3><p>{group.learningLevel?.name}</p>
        <div className="group-meta"><span><UserRound size={12} /> {group.teacher.fullName}</span><span><Users size={12} /> {group.enrollments.length} طلاب</span></div>
        {group.schedules.map((s) => <div className="list-row" key={`${s.dayOfWeek}-${s.startTime}`}><span className="list-icon"><CalendarDays size={15} /></span><div className="list-copy"><strong>{days[s.dayOfWeek]}</strong><small>{s.startTime}</small></div></div>)}
        {group.videoRooms[0] && <Link className="action-btn" href={`/classroom/${group.videoRooms[0].roomCode}`}>دخول الفصل</Link>}
      </article>)}
      {!groups.length && !error && <div className="empty-state">لا توجد مجموعات مسندة حالياً.</div>}
    </div>
  </DashboardShell>;
}

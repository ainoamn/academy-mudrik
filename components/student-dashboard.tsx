'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarCheck, Award, Target } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { RewardPreview } from './academy-programs';
import { api } from '@/lib/api-client';

type StudentMe = {
  student: { name: string; currentLevel: { name: string } | null; linkPin?: string; code?: string };
  metrics: { surahCount: number; attendanceRate: number; planProgress: number; achievements: number };
  plan: { newTarget: string | null; revisionTarget: string | null; progressPct: number } | null;
  groups: { group: { name: string; teacher: { fullName: string }; videoRooms: { roomCode: string }[] } }[];
};

export function StudentDashboard() {
  const [data, setData] = useState<StudentMe | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<StudentMe>('/api/students/me').then(setData).catch((err) => setError(err.message)); }, []);
  const name = data?.student.name || '...';
  const nextGroup = data?.groups[0]?.group;
  return <DashboardShell role="student" activePath="/student" title={`مرحباً بك يا ${name}`} subtitle="هذه مساحتك التعليمية لمتابعة الحلقات والحفظ والمراجعة والإنجازات." userName={name}>
    {error && <div className="form-message">{error}</div>}
    <div className="callout"><div><strong>مستواك التعليمي الحالي: {data?.student.currentLevel?.name || 'بانتظار الاعتماد'}</strong><p>يمكنك طلب مستوى آخر، وسيتم تقييم مدى مناسبته قبل اعتماده. رمز الربط لولي الأمر: {data?.student.linkPin || '—'}</p></div><Link className="btn btn-primary" href="/student/wird">تسجيل ورد اليوم</Link></div>
    <div className="metrics-grid">
      <Metric icon={BookOpen} value={String(data?.metrics.surahCount ?? 0)} label="سورة في سجل الحفظ" />
      <Metric icon={CalendarCheck} value={`${data?.metrics.attendanceRate ?? 0}%`} label="نسبة الحضور" />
      <Metric icon={Target} value={`${data?.metrics.planProgress ?? 0}%`} label="إنجاز الخطة الحالية" />
      <Metric icon={Award} value={String(data?.metrics.achievements ?? 0)} label="إنجازات وشهادات" />
    </div>
    <RewardPreview/>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h2>خطة الحفظ والمراجعة</h2><p>ملخص تقدمك في الخطة الأسبوعية</p></div><Link href="/student/plan" className="text-link">عرض الخطة ←</Link></div>
        <div className="child-card"><div className="child-avatar"><BookOpen size={19} /></div><div className="child-info"><strong>الحفظ الجديد</strong><small>{data?.plan?.newTarget || 'لا توجد خطة حالية'}</small></div></div>
        <div className="child-card"><div className="child-info"><strong>المراجعة</strong><small>{data?.plan?.revisionTarget || '—'}</small></div></div>
      </section>
      <section className="panel"><div className="panel-head"><div><h2>الحلقة القادمة</h2></div></div>
        <div className="list-row"><div className="list-copy"><strong>{nextGroup?.name || 'لا توجد حلقة مسندة'}</strong><small>{nextGroup?.teacher.fullName}</small></div></div>
        {nextGroup?.videoRooms[0] && <Link href={`/classroom/${nextGroup.videoRooms[0].roomCode}`} className="btn btn-primary btn-block">دخول الفصل</Link>}
        <Link href="/student/my-groups" className="btn btn-secondary btn-block" style={{ marginTop: 10 }}>عرض مجموعاتي</Link>
      </section>
    </div>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof BookOpen; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{label}</small></div>; }

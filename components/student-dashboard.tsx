'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarCheck, Award, Target } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { RewardPreview } from './academy-programs';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type StudentMe = {
  student: { name: string; currentLevel: { name: string } | null; linkPin?: string; code?: string };
  metrics: { surahCount: number; attendanceRate: number; planProgress: number; achievements: number };
  plan: { newTarget: string | null; revisionTarget: string | null; progressPct: number } | null;
  groups: { group: { name: string; teacher: { fullName: string }; videoRooms: { roomCode: string }[] } }[];
};

export function StudentDashboard() {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<StudentMe | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<StudentMe>('/api/students/me').then(setData).catch((err) => setError(err.message)); }, []);
  const name = data?.student.name || '...';
  const nextGroup = data?.groups[0]?.group;
  return <DashboardShell role="student" activePath="/student" title={en ? `Welcome, ${name}` : `مرحباً بك يا ${name}`} subtitle={en ? 'Your learning space for circles, memorisation, review, and achievements.' : 'هذه مساحتك التعليمية لمتابعة الحلقات والحفظ والمراجعة والإنجازات.'} userName={name}>
    {error && <div className="form-message">{error}</div>}
    <div className="callout"><div><strong>{pick('مستواك التعليمي الحالي: ', 'Your current level: ')}{data?.student.currentLevel?.name || pick('بانتظار الاعتماد', 'Awaiting approval')}</strong><p>{pick('يمكنك طلب مستوى آخر، وسيتم تقييم مدى مناسبته قبل اعتماده. رمز الربط لولي الأمر: ', 'You may request another level. Suitability is assessed before approval. Parent link PIN: ')}{data?.student.linkPin || '—'}</p></div><Link className="btn btn-primary" href="/student/wird">{pick('تسجيل ورد اليوم', 'Record today’s wird')}</Link></div>
    <div className="metrics-grid">
      <Metric icon={BookOpen} value={String(data?.metrics.surahCount ?? 0)} label={pick('سورة في سجل الحفظ', 'Surahs in the memorisation record')} />
      <Metric icon={CalendarCheck} value={`${data?.metrics.attendanceRate ?? 0}%`} label={pick('نسبة الحضور', 'Attendance rate')} />
      <Metric icon={Target} value={`${data?.metrics.planProgress ?? 0}%`} label={pick('إنجاز الخطة الحالية', 'Current plan progress')} />
      <Metric icon={Award} value={String(data?.metrics.achievements ?? 0)} label={pick('إنجازات وشهادات', 'Achievements and certificates')} />
    </div>
    <RewardPreview/>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h2>{pick('خطة الحفظ والمراجعة', 'Memorisation and review plan')}</h2><p>{pick('ملخص تقدمك في الخطة الأسبوعية', 'A summary of this week’s plan')}</p></div><Link href="/student/plan" className="text-link">{pick('عرض الخطة ←', 'View plan →')}</Link></div>
        <div className="child-card"><div className="child-avatar"><BookOpen size={19} /></div><div className="child-info"><strong>{pick('الحفظ الجديد', 'New memorisation')}</strong><small>{data?.plan?.newTarget || pick('لا توجد خطة حالية', 'No current plan')}</small></div></div>
        <div className="child-card"><div className="child-info"><strong>{pick('المراجعة', 'Review')}</strong><small>{data?.plan?.revisionTarget || '—'}</small></div></div>
      </section>
      <section className="panel"><div className="panel-head"><div><h2>{pick('الحلقة القادمة', 'Next circle')}</h2></div></div>
        <div className="list-row"><div className="list-copy"><strong>{nextGroup?.name || pick('لا توجد حلقة مسندة', 'No circle assigned')}</strong><small>{nextGroup?.teacher.fullName}</small></div></div>
        {nextGroup?.videoRooms[0] && <Link href={`/classroom/${nextGroup.videoRooms[0].roomCode}`} className="btn btn-primary btn-block">{pick('دخول الفصل', 'Enter classroom')}</Link>}
        <Link href="/student/my-groups" className="btn btn-secondary btn-block" style={{ marginTop: 10 }}>{pick('عرض مجموعاتي', 'View my groups')}</Link>
      </section>
    </div>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof BookOpen; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{label}</small></div>; }

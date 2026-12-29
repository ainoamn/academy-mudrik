'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, CalendarCheck, BookOpen, AlertTriangle } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type ParentDash = {
  name: string;
  children: { id: string; name: string; level?: string; groups: string[]; wirdToday?: boolean; warnings?: number; academicStatus?: string }[];
  metrics: { children: number; attendanceRate: number; pendingWird?: number; openWarnings?: number };
};

export function ParentDashboard() {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<ParentDash | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<ParentDash>('/api/dashboard').then(setData).catch((err) => setError(err.message)); }, []);
  return <DashboardShell role="parent" activePath="/parent" title={en ? 'Parent dashboard' : 'لوحة ولي الأمر'} subtitle={en ? 'Follow your children’s wird, attendance, circles, and warnings in one place.' : 'تابع ورد أبنائك وحضورهم وحلقاتهم وإنذاراتهم من مكان واحد.'} userName={data?.name || (en ? 'Parent' : 'ولي الأمر')}>
    {error && <div className="form-message">{error}</div>}
    <div className="metrics-grid">
      <Metric icon={Users} value={String(data?.metrics.children ?? 0)} label={pick('الأبناء المسجلون', 'Registered children')} />
      <Metric icon={CalendarCheck} value={`${data?.metrics.attendanceRate ?? 0}%`} label={pick('معدل الحضور', 'Attendance rate')} />
      <Metric icon={BookOpen} value={String(data?.metrics.pendingWird ?? 0)} label={pick('ورد اليوم غير مسجّل', 'Today’s wird not recorded')} />
      <Metric icon={AlertTriangle} value={String(data?.metrics.openWarnings ?? 0)} label={pick('إنذارات مفتوحة', 'Open warnings')} />
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('ملخص الأبناء', 'Children summary')}</h2></div><Link href="/parent/children" className="text-link">{pick('عرض الكل ←', 'View all →')}</Link></div>
      {(data?.children ?? []).map((child) => <Link href={`/parent/children/${child.id}`} className="child-card" key={child.id}>
        <div className="child-avatar">{child.name.slice(0, 1)}</div>
        <div className="child-info"><strong>{child.name}</strong><small>{child.groups.join(en ? ', ' : '، ') || child.level || pick('بانتظار التسكين', 'Awaiting placement')} · {pick('الورد: ', 'Wird: ')}{child.wirdToday ? pick('مكتمل', 'Complete') : pick('لم يُسجّل', 'Not recorded')} · {pick('إنذارات: ', 'Warnings: ')}{child.warnings ?? 0}</small></div>
      </Link>)}
      {!data?.children.length && <div className="empty-state">{pick('لا يوجد أبناء مرتبطون بعد. يمكنك إضافة ابن من صفحة أبنائي.', 'No linked children yet. You can add a child from My children.')}</div>}
    </section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) {
  return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{label}</small></div>;
}

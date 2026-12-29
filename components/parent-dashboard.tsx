'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, CalendarCheck, BookOpen } from 'lucide-react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

type ParentDash = {
  name: string;
  children: { id: string; name: string; level?: string; groups: string[] }[];
  metrics: { children: number; attendanceRate: number };
};

export function ParentDashboard() {
  const [data, setData] = useState<ParentDash | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<ParentDash>('/api/dashboard').then(setData).catch((err) => setError(err.message)); }, []);
  return <DashboardShell role="parent" activePath="/parent" title="لوحة ولي الأمر" subtitle="تابع رحلة أبنائك التعليمية وحضورهم ومستوى تقدمهم في الأكاديمية." userName={data?.name || 'ولي الأمر'}>
    {error && <div className="form-message">{error}</div>}
    <div className="metrics-grid">
      <Metric icon={Users} value={String(data?.metrics.children ?? 0)} label="الأبناء المسجلون" />
      <Metric icon={CalendarCheck} value={`${data?.metrics.attendanceRate ?? 0}%`} label="معدل الحضور" />
      <Metric icon={BookOpen} value={String(data?.children.length ?? 0)} label="ملفات مرتبطة" />
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>ملخص الأبناء</h2></div><Link href="/parent/children" className="text-link">عرض الكل ←</Link></div>
      {(data?.children ?? []).map((child) => <div className="child-card" key={child.id}>
        <div className="child-avatar">{child.name.slice(0, 1)}</div>
        <div className="child-info"><strong>{child.name}</strong><small>{child.groups.join('، ') || child.level || 'بانتظار التسكين'}</small></div>
      </div>)}
      {!data?.children.length && <div className="empty-state">لا يوجد أبناء مرتبطون بعد. يمكنك إضافة ابن من صفحة أبنائي.</div>}
    </section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) {
  return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{label}</small></div>;
}

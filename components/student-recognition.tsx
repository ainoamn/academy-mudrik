'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { Award, Crown, Star, Trophy } from 'lucide-react';
import { RewardPreview } from './academy-programs';
import { api } from '@/lib/api-client';

export function StudentRecognition() {
  const [data, setData] = useState<{ student: { name: string }; points: number; rewards: { id: string; title: string; kind: string; points: number }[] } | null>(null);
  useEffect(() => { api<typeof data>('/api/students/me').then(setData).catch(() => undefined); }, []);
  const rewards = data?.rewards ?? [];
  return <DashboardShell role="student" activePath="/student/achievements" title="إنجازاتي ومكافآتي" subtitle="تابع النقاط والأوسمة والكؤوس والتيجان." userName={data?.student.name || 'الطالب'}>
    <div className="metrics-grid">
      <Metric icon={Star} value={String(data?.points ?? 0)} label="إجمالي النقاط" />
      <Metric icon={Trophy} value={String(rewards.filter((r) => r.kind === 'TROPHY').length)} label="الكؤوس" />
      <Metric icon={Crown} value={String(rewards.filter((r) => r.kind === 'CROWN').length)} label="التيجان" />
      <Metric icon={Award} value={String(rewards.length)} label="الإنجازات" />
    </div>
    <RewardPreview />
    <section className="panel" style={{ marginTop: 17 }}>{rewards.map((r) => <div className="list-row" key={r.id}><div className="list-copy"><strong>{r.title}</strong><small>{r.points} نقطة</small></div></div>)}</section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Star; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{label}</small></div>; }

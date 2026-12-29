'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { Award, Crown, Star, Trophy } from 'lucide-react';
import { RewardPreview } from './academy-programs';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

export function StudentRecognition() {
  const { pick } = useLocale();
  const [data, setData] = useState<{ student: { name: string }; points: number; rewards: { id: string; title: string; kind: string; points: number }[]; certificates?: { id: string; title: string; certificateNo: string; verificationCode: string; issuedAt: string | null }[] } | null>(null);
  useEffect(() => { api<typeof data>('/api/students/me').then(setData).catch(() => undefined); }, []);
  const rewards = data?.rewards ?? [];
  const certificates = data?.certificates ?? [];
  return <DashboardShell role="student" activePath="/student/achievements" title={pick('إنجازاتي وشهاداتي', 'My achievements and certificates')} subtitle={pick('تابع النقاط والأوسمة والشهادات القابلة للتحقق.', 'Follow points, medals, and certificates that can be verified.')} userName={data?.student.name || pick('الطالب', 'Student')}>
    <div className="metrics-grid">
      <Metric icon={Star} value={String(data?.points ?? 0)} label={pick('إجمالي النقاط', 'Total points')} />
      <Metric icon={Trophy} value={String(rewards.filter((r) => r.kind === 'TROPHY').length)} label={pick('الكؤوس', 'Cups')} />
      <Metric icon={Crown} value={String(rewards.filter((r) => r.kind === 'CROWN').length)} label={pick('التيجان', 'Crowns')} />
      <Metric icon={Award} value={String(rewards.length)} label={pick('الإنجازات', 'Achievements')} />
    </div>
    <RewardPreview />
    <section className="panel" style={{ marginTop: 17 }}>{rewards.map((r) => <div className="list-row" key={r.id}><div className="list-copy"><strong>{r.title}</strong><small>{r.points} {pick('نقطة', 'points')}</small></div></div>)}</section>
    <section className="panel" style={{ marginTop: 17 }}><div className="panel-head"><div><h2>{pick('الشهادات', 'Certificates')}</h2><p>{pick('يمكن التحقق منها برقم التحقق دون تسجيل الدخول.', 'They can be verified with the code without signing in.')}</p></div></div>
      {certificates.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.certificateNo} · {pick('رمز التحقق', 'Verification code')} {row.verificationCode}</small></div><a className="action-btn" href={`/verify/${row.verificationCode}`}>{pick('تحقق', 'Verify')}</a></div>)}
      {!certificates.length && <div className="empty-state">{pick('لا توجد شهادات صادرة بعد.', 'No certificates issued yet.')}</div>}
    </section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Star; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{label}</small></div>; }

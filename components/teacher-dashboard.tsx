'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { Users, BookOpen, Check, UserRoundX } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type TeacherDash = {
  name: string;
  studentCount: number;
  groups: { id: string; name: string; enrollments: { student: { id: string; user: { fullName: string } } }[]; sessions: { id: string; title: string }[]; videoRooms?: { roomCode: string }[] }[];
  todaySession?: { id: string; title: string };
};

export function TeacherDashboard() {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [data, setData] = useState<TeacherDash | null>(null);
  const [warnings, setWarnings] = useState<{ id: string; title: string; details?: string | null; student?: { user?: { fullName: string } } }[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function load() {
    const dash = await api<TeacherDash>('/api/dashboard');
    const groups = await api<{ groups: TeacherDash['groups'] }>('/api/groups');
    const discipline = await api<{ warnings: typeof warnings }>('/api/discipline');
    setWarnings(discipline.warnings.filter((row) => !(row as { resolvedAt?: string }).resolvedAt));
    setData({ ...dash, groups: groups.groups });
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function mark(sessionId: string, studentId: string, status: 'PRESENT' | 'ABSENT') {
    try {
      await api('/api/attendance', { method: 'POST', body: JSON.stringify({ sessionId, studentId, status }) });
      setMessage(pick('تم حفظ الحضور في قاعدة البيانات.', 'Attendance saved.'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : pick('تعذر حفظ الحضور.', 'Could not save attendance.'));
    }
  }

  const group = data?.groups[0];
  const sessionId = data?.todaySession?.id || group?.sessions[0]?.id;
  return <DashboardShell role="teacher" activePath="/teacher" title={en ? 'Teacher dashboard' : 'لوحة المعلم'} subtitle={en ? 'Manage circles, students, attendance, and assessments from one workspace.' : 'إدارة الحلقات والطلاب والحضور والتقييمات من مساحة عمل واحدة.'} userName={data?.name || (en ? 'Teacher' : 'المعلم')}>
    {error && <div className="form-message">{error}</div>}
    <div className="callout"><div><strong>{group?.name || pick('لا توجد حلقة مسندة', 'No circle assigned')}</strong><p>{pick('يمكن فتح الفصل المباشر بعد التحقق من الاعتماد.', 'The live classroom opens after the account is verified.')}</p></div><Link href="/teacher/groups" className="btn btn-primary">{pick('إدارة الحلقات', 'Manage circles')}</Link></div>
    <div className="metrics-grid">
      <Metric icon={Users} value={String(data?.studentCount ?? 0)} label={pick('إجمالي الطلاب', 'Total students')} />
      <Metric icon={BookOpen} value={String(data?.groups.length ?? 0)} label={pick('الحلقات النشطة', 'Active circles')} />
    </div>
    <section className="panel"><div className="panel-head"><div><h2>{pick('تسجيل حضور الحلقة', 'Record circle attendance')}</h2><p>{group?.name}</p></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الطالب', 'Student')}</th><th>{pick('تحديث الحضور', 'Update attendance')}</th></tr></thead><tbody>
        {(group?.enrollments ?? []).map((row) => <tr key={row.student.id}><td>{row.student.user.fullName}</td><td>
          <button className="action-btn" disabled={!sessionId} onClick={() => sessionId && mark(sessionId, row.student.id, 'PRESENT')}><Check size={11} /> {pick('حاضر', 'Present')}</button>
          <button className="action-btn" disabled={!sessionId} onClick={() => sessionId && mark(sessionId, row.student.id, 'ABSENT')}><UserRoundX size={11} /> {pick('غائب', 'Absent')}</button>
        </td></tr>)}
      </tbody></table></div>
      {message && <p>{message}</p>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>{pick('إنذارات تحتاج متابعة', 'Warnings that need follow-up')}</h2></div></div>
      {warnings.slice(0, 6).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.title}</strong><small>{row.details}</small></div></div>)}
      {!warnings.length && <div className="empty-state">{pick('لا توجد إنذارات مفتوحة.', 'No open warnings.')}</div>}
    </section>
  </DashboardShell>;
}
function Metric({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) { return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={17}/></span></div><strong>{value}</strong><small>{label}</small></div>; }

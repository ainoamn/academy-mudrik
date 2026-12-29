'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type Role = 'parent' | 'student' | 'teacher' | 'admin';

export function SectionPage({ role, section }: { role: Role; section: string }) {
  const { pick } = useLocale();
  const [rows, setRows] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [childName, setChildName] = useState('');

  useEffect(() => {
    async function load() {
      if (role === 'parent' && section === 'children') {
        const result = await api<{ children: { student: { user: { fullName: string }; currentLevel?: { name: string } | null } }[] }>('/api/parent/children');
        setRows(result.children.map((c) => `${c.student.user.fullName} · ${c.student.currentLevel?.name || pick('بدون مستوى معتمد', 'No approved level')}`));
      } else if (role === 'teacher' && (section === 'groups' || section === 'attendance')) {
        const result = await api<{ groups: { name: string; enrollments: unknown[] }[] }>('/api/groups');
        setRows(result.groups.map((g) => `${g.name} · ${g.enrollments.length} ${pick('طلاب', 'students')}`));
      } else if (role === 'teacher' && section === 'evaluations') {
        const result = await api<{ records: { surahNumber: number; student: { user: { fullName: string } } }[] }>('/api/assessments');
        setRows(result.records.map((r) => `${r.student.user.fullName} · ${pick('سورة', 'Surah')} ${r.surahNumber}`));
      } else if (role === 'admin' && section === 'users') {
        const result = await api<{ users: { fullName: string; role: string; status: string }[] }>('/api/users');
        setRows(result.users.map((u) => `${u.fullName} · ${u.role} · ${u.status}`));
      } else if (role === 'student' && section === 'plan') {
        const result = await api<{ plan: { newTarget: string | null; revisionTarget: string | null } | null; student: { name: string } }>('/api/students/me');
        setName(result.student.name);
        setRows([result.plan?.newTarget || pick('لا توجد خطة حفظ', 'No memorisation plan'), result.plan?.revisionTarget || pick('لا توجد خطة مراجعة', 'No review plan')]);
      } else if (role === 'parent' && (section === 'schedule' || section === 'reports')) {
        const result = await api<{ children: { name: string; groups: string[] }[] }>('/api/dashboard');
        setRows(result.children.map((c) => `${c.name}: ${c.groups.join(pick('، ', ', ')) || pick('لا توجد حلقات', 'No circles')}`));
      } else {
        setRows([pick('لا توجد سجلات إضافية في هذه الشاشة حالياً.', 'No extra records on this screen yet.')]);
      }
    }
    load().catch((err) => setError(err.message));
  }, [role, section, pick]);

  async function addChild() {
    await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ fullName: childName, consent: true }) });
    setChildName('');
    const result = await api<{ children: { student: { user: { fullName: string } } }[] }>('/api/parent/children');
    setRows(result.children.map((c) => c.student.user.fullName));
  }

  const titles: Record<string, string> = {
    children: pick('أبنائي', 'My children'), schedule: pick('جدول الحلقات', 'Circle schedule'), reports: pick('التقارير والتقييمات', 'Reports and assessments'), settings: pick('إعدادات الحساب', 'Account settings'),
    plan: pick('خطة الحفظ والمراجعة', 'Memorisation and review plan'), groups: pick('مجموعاتي التعليمية', 'My learning groups'), attendance: pick('الحضور والغياب', 'Attendance'), evaluations: pick('التقييمات والتسميع', 'Assessments and recitation'),
    users: pick('المستخدمون والصلاحيات', 'Users and permissions'), academic: pick('البرامج والحلقات', 'Programmes and circles'),
  };

  return <DashboardShell role={role} activePath={`/${role}/${section}`} title={titles[section] || pick('مساحة العمل', 'Workspace')} subtitle={pick('بيانات مرتبطة بقاعدة الأكاديمية وصلاحيات الحساب.', 'Data linked to the academy database and account permissions.')} userName={name || pick('مستخدم الأكاديمية', 'Academy user')}>
    {error && <div className="form-message">{error}</div>}
    {role === 'parent' && section === 'children' && <div className="panel" style={{ marginBottom: 16 }}><label className="form-field"><span>{pick('إضافة ابن/ابنة', 'Add a child')}</span><input value={childName} onChange={(e) => setChildName(e.target.value)} /></label><button className="btn btn-primary" onClick={addChild}>{pick('حفظ وربط الحساب', 'Save and link account')}</button></div>}
    <section className="panel">{rows.map((row) => <div className="list-row" key={row}><div className="list-copy"><strong>{row}</strong></div></div>)}</section>
  </DashboardShell>;
}

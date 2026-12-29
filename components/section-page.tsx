'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';

type Role = 'parent' | 'student' | 'teacher' | 'admin';

export function SectionPage({ role, section }: { role: Role; section: string }) {
  const [rows, setRows] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [childName, setChildName] = useState('');

  useEffect(() => {
    async function load() {
      if (role === 'parent' && section === 'children') {
        const result = await api<{ children: { student: { user: { fullName: string }; currentLevel?: { name: string } | null } }[] }>('/api/parent/children');
        setRows(result.children.map((c) => `${c.student.user.fullName} · ${c.student.currentLevel?.name || 'بدون مستوى معتمد'}`));
      } else if (role === 'teacher' && (section === 'groups' || section === 'attendance')) {
        const result = await api<{ groups: { name: string; enrollments: unknown[] }[] }>('/api/groups');
        setRows(result.groups.map((g) => `${g.name} · ${g.enrollments.length} طلاب`));
      } else if (role === 'teacher' && section === 'evaluations') {
        const result = await api<{ records: { surahNumber: number; student: { user: { fullName: string } } }[] }>('/api/assessments');
        setRows(result.records.map((r) => `${r.student.user.fullName} · سورة ${r.surahNumber}`));
      } else if (role === 'admin' && section === 'users') {
        const result = await api<{ users: { fullName: string; role: string; status: string }[] }>('/api/users');
        setRows(result.users.map((u) => `${u.fullName} · ${u.role} · ${u.status}`));
      } else if (role === 'student' && section === 'plan') {
        const result = await api<{ plan: { newTarget: string | null; revisionTarget: string | null } | null; student: { name: string } }>('/api/students/me');
        setName(result.student.name);
        setRows([result.plan?.newTarget || 'لا توجد خطة حفظ', result.plan?.revisionTarget || 'لا توجد خطة مراجعة']);
      } else if (role === 'parent' && (section === 'schedule' || section === 'reports')) {
        const result = await api<{ children: { name: string; groups: string[] }[] }>('/api/dashboard');
        setRows(result.children.map((c) => `${c.name}: ${c.groups.join('، ') || 'لا توجد حلقات'}`));
      } else {
        setRows(['لا توجد سجلات إضافية في هذه الشاشة حالياً.']);
      }
    }
    load().catch((err) => setError(err.message));
  }, [role, section]);

  async function addChild() {
    await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ fullName: childName, consent: true }) });
    setChildName('');
    const result = await api<{ children: { student: { user: { fullName: string } } }[] }>('/api/parent/children');
    setRows(result.children.map((c) => c.student.user.fullName));
  }

  const titles: Record<string, string> = {
    children: 'أبنائي', schedule: 'جدول الحلقات', reports: 'التقارير والتقييمات', settings: 'إعدادات الحساب',
    plan: 'خطة الحفظ والمراجعة', groups: 'مجموعاتي التعليمية', attendance: 'الحضور والغياب', evaluations: 'التقييمات والتسميع',
    users: 'المستخدمون والصلاحيات', academic: 'البرامج والحلقات',
  };

  return <DashboardShell role={role} activePath={`/${role}/${section}`} title={titles[section] || 'مساحة العمل'} subtitle="بيانات مرتبطة بقاعدة الأكاديمية وصلاحيات الحساب." userName={name || 'مستخدم الأكاديمية'}>
    {error && <div className="form-message">{error}</div>}
    {role === 'parent' && section === 'children' && <div className="panel" style={{ marginBottom: 16 }}><label className="form-field"><span>إضافة ابن/ابنة</span><input value={childName} onChange={(e) => setChildName(e.target.value)} /></label><button className="btn btn-primary" onClick={addChild}>حفظ وربط الحساب</button></div>}
    <section className="panel">{rows.map((row) => <div className="list-row" key={row}><div className="list-copy"><strong>{row}</strong></div></div>)}</section>
  </DashboardShell>;
}

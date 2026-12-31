'use client';

import { useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLiveQuery } from '@/lib/use-live-query';
import { useLocale } from './locale-provider';

type Role = 'parent' | 'student' | 'teacher' | 'admin';

export function SectionPage({ role, section }: { role: Role; section: string }) {
  const { pick } = useLocale();
  const me = useLiveQuery<{ plan: { newTarget: string | null; revisionTarget: string | null } | null; student: { name: string } }>(role === 'student' ? '/api/students/me' : null);
  const [childName, setChildName] = useState('');
  const name = me.data?.student.name || '';
  const error = me.error;
  const rows = role === 'student'
    ? [me.data?.plan?.newTarget || pick('لا توجد خطة حفظ', 'No memorisation plan'), me.data?.plan?.revisionTarget || pick('لا توجد خطة مراجعة', 'No review plan')]
    : [pick('لا توجد سجلات إضافية في هذه الشاشة حالياً.', 'No extra records on this screen yet.')];

  async function addChild() {
    await api('/api/parent/children', { method: 'POST', body: JSON.stringify({ fullName: childName, consent: true }) });
    setChildName('');
    await me.load();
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

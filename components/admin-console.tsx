'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLiveQuery } from '@/lib/use-live-query';
import { useLocale } from './locale-provider';

const DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const SECTION_ALIAS: Record<string, string> = {
  users: 'accounts',
  finance: 'subscriptions',
  academic: 'workshops',
  placement: 'students',
  engagement: 'evaluations',
  'teacher-applications': 'teachers',
};

export function AdminConsole({ section = 'overview' }: { section?: string }) {
  const { pick } = useLocale();
  const current = SECTION_ALIAS[section] || section;
  const titles: Record<string, [string, string]> = {
    overview: [pick('لوحة إدارة الأكاديمية', 'Academy management console'), pick('إدارة الموقع والطلاب والمشرفين والمدرسين والاشتراكات والجداول.', 'Manage the site, students, supervisors, teachers, subscriptions, and schedules.')],
    website: [pick('إدارة الموقع', 'Website management'), pick('نصوص الصفحات العامة والبرامج الظاهرة للزوار.', 'Public page text and programmes shown to visitors.')],
    students: [pick('إدارة الطلاب', 'Student management'), pick('الملف الكامل: البيانات والاشتراك والمدفوعات والحضور والتقييم وولي الأمر.', 'Complete file: data, subscription, payments, attendance, evaluation, and parent.')],
    parents: [pick('أولياء الأمور', 'Parents'), pick('بيانات ولي الأمر والأبناء المرتبطون والمدفوعات.', 'Parent data, linked children, and payments.')],
    supervisors: [pick('إدارة المشرفين', 'Supervisor management'), pick('المشرفون الأكاديميون وموظفو القبول والمالية والدعم.', 'Academic supervisors and admissions, finance, and support staff.')],
    teachers: [pick('إدارة المدرسين', 'Teacher management'), pick('بيانات المدرس وطلبته واستحقاقه وتقييمه وتنبيهاته.', 'Teacher data, students, entitlements, evaluation, and alerts.')],
    accounts: [pick('إدارة الحسابات', 'Account management'), pick('إنشاء الحسابات وتغيير الدور والحالة وفتح الملف الكامل.', 'Create accounts, change role or status, and open the full file.')],
    subscriptions: [pick('الاشتراكات والحسابات المالية', 'Subscriptions and finance'), pick('الاشتراكات والفواتير والمدفوعات.', 'Subscriptions, invoices, and payments.')],
    packages: [pick('الباقات', 'Packages'), pick('باقات الاشتراك وأسعارها ودورتها.', 'Subscription packages, prices, and billing cycles.')],
    schedules: [pick('الجداول', 'Schedules'), pick('مواعيد الحلقات وأيامها ومدتها.', 'Circle days, times, and duration.')],
    groups: [pick('الحلقات', 'Circles'), pick('إنشاء الحلقات وإسناد المعلمين والسعة.', 'Create circles and assign teachers and capacity.')],
    workshops: [pick('الورش والكورسات', 'Workshops and courses'), pick('إنشاء الورش وتحديد الرسوم والسعة.', 'Create workshops and set fees and capacity.')],
    evaluations: [pick('التقييمات', 'Evaluations'), pick('تسجيل التقييمات ومراجعة نتائج التسميع.', 'Record assessments and review recitation results.')],
    reports: [pick('الكشوفات والتقارير', 'Statements and reports'), pick('كشوف الطلاب والحضور والتقييمات والاشتراكات.', 'Student lists, attendance, assessments, and subscriptions.')],
    admissions: [pick('طلبات الالتحاق', 'Admission requests'), pick('مراجعة طلبات التسجيل الجديدة.', 'Review new registration requests.')],
    settings: [pick('إعدادات النظام', 'System settings'), pick('حالة التكاملات دون كشف الأسرار.', 'Integration status without exposing secrets.')],
  };
  const [title, subtitle] = titles[current] || titles.overview;
  return (
    <DashboardShell role="admin" activePath={current === 'overview' ? '/ADMIN' : `/ADMIN/${current}`} title={title} subtitle={subtitle} userName={pick('مدير الأكاديمية', 'Academy admin')}>
      <AdminSection section={current} />
    </DashboardShell>
  );
}

function AdminSection({ section }: { section: string }) {
  if (section === 'overview') return <OverviewBoard />;
  if (section === 'website') return <WebsiteBoard />;
  if (section === 'students') return <StudentsBoard />;
  if (section === 'parents') return <ParentsBoard />;
  if (section === 'supervisors') return <PeopleBoard section="supervisors" />;
  if (section === 'teachers') return <TeachersBoard />;
  if (section === 'accounts') return <AccountsBoard />;
  if (section === 'subscriptions') return <SubscriptionsBoard />;
  if (section === 'packages') return <PackagesBoard />;
  if (section === 'schedules') return <SchedulesBoard />;
  if (section === 'groups') return <GroupsBoard />;
  if (section === 'workshops') return <WorkshopsBoard />;
  if (section === 'evaluations') return <EvaluationsBoard />;
  if (section === 'reports') return <ReportsBoard />;
  if (section === 'admissions') return <AdmissionsBoard />;
  if (section === 'settings') return <SettingsBoard />;
  return <OverviewBoard />;
}

function useConsole<T>(section: string) {
  return useLiveQuery<T>(`/api/admin/console?section=${section}`);
}

async function act(body: Record<string, unknown>) {
  return api('/api/admin/console', { method: 'POST', body: JSON.stringify(body) });
}

function OverviewBoard() {
  const { pick } = useLocale();
  const { data, error } = useConsole<{ metrics: Record<string, number> }>('overview');
  const cards = [
    ['students', pick('الطلاب', 'Students'), '/ADMIN/students'],
    ['teachers', pick('المدرسون', 'Teachers'), '/ADMIN/teachers'],
    ['supervisors', pick('المشرفون', 'Supervisors'), '/ADMIN/supervisors'],
    ['groups', pick('الحلقات', 'Circles'), '/ADMIN/groups'],
    ['subscriptions', pick('الاشتراكات', 'Subscriptions'), '/ADMIN/subscriptions'],
    ['packages', pick('الباقات', 'Packages'), '/ADMIN/packages'],
    ['workshops', pick('الورش', 'Workshops'), '/ADMIN/workshops'],
    ['assessments', pick('التقييمات', 'Evaluations'), '/ADMIN/evaluations'],
    ['pendingRequests', pick('طلبات معلّقة', 'Pending requests'), '/ADMIN/admissions'],
  ] as const;
  return <>
    {error && <div className="form-message">{error}</div>}
    <div className="admin-hub">
      {cards.map(([key, label, href]) => (
        <Link key={key} href={href} className="admin-hub-card">
          <strong>{data?.metrics[key] ?? 0}</strong>
          <span>{label}</span>
        </Link>
      ))}
    </div>
    <div className="admin-hub-links">
      <Link className="btn btn-secondary" href="/ADMIN/website">{pick('إدارة الموقع', 'Manage website')}</Link>
      <Link className="btn btn-secondary" href="/ADMIN/accounts">{pick('الحسابات', 'Accounts')}</Link>
      <Link className="btn btn-secondary" href="/ADMIN/schedules">{pick('الجداول', 'Schedules')}</Link>
      <Link className="btn btn-primary" href="/ADMIN/reports">{pick('الكشوفات', 'Statements')}</Link>
    </div>
  </>;
}

function WebsiteBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ contents: any[]; programs: any[] }>('website');
  const [draft, setDraft] = useState({ slug: 'news-2', titleAr: '', titleEn: '', bodyAr: '', bodyEn: '' });
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('محتوى الموقع', 'Site content')}</h2></div></div>
      {(data?.contents || []).map((row) => (
        <div className="list-row" key={row.id}>
          <div className="list-copy"><strong>{row.titleAr}</strong><small>{row.slug} · {row.status}</small></div>
          <Link className="action-btn" href={`/ADMIN/website/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
          <button className="action-btn" onClick={() => setDraft(row)}>{pick('تعديل', 'Edit')}</button>
        </div>
      ))}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('المعرّف', 'Slug')}</span><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} /></label>
        <label className="form-field"><span>{pick('العنوان عربي', 'Arabic title')}</span><input value={draft.titleAr} onChange={(e) => setDraft({ ...draft, titleAr: e.target.value })} /></label>
        <label className="form-field"><span>{pick('العنوان إنجليزي', 'English title')}</span><input value={draft.titleEn} onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })} /></label>
        <label className="form-field"><span>{pick('النص عربي', 'Arabic body')}</span><textarea value={draft.bodyAr} onChange={(e) => setDraft({ ...draft, bodyAr: e.target.value })} /></label>
        <label className="form-field"><span>{pick('النص إنجليزي', 'English body')}</span><textarea value={draft.bodyEn} onChange={(e) => setDraft({ ...draft, bodyEn: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await act({ action: 'saveSiteContent', ...draft, status: 'PUBLISHED' }); setMessage(pick('تم حفظ محتوى الموقع.', 'Site content saved.')); await load(); }}>{pick('حفظ المحتوى', 'Save content')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('برامج الموقع', 'Site programmes')}</h2></div></div>
      {(data?.programs || []).map((row) => (
        <div className="list-row" key={row.id}>
          <div className="list-copy"><strong>{row.name}</strong><small>{row.status}</small></div>
          <button className="action-btn" onClick={async () => { await act({ action: 'updateProgram', id: row.id, status: row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }); await load(); }}>{row.status === 'ACTIVE' ? pick('إخفاء', 'Hide') : pick('إظهار', 'Show')}</button>
        </div>
      ))}
    </section>
  </>;
}

function StudentsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ students: any[] }>('students');
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('اسم الطالب', 'Student name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الهاتف', 'Phone')}</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { const result = await act({ action: 'createAccount', role: 'STUDENT', ...form }) as { tempPassword: string }; setMessage(pick(`أُنشئ حساب الطالب. كلمة المرور المؤقتة ${result.tempPassword}`, `Student account created. Temporary password ${result.tempPassword}`)); setForm({ fullName: '', phone: '' }); await load(); }}>{pick('إضافة طالب', 'Add student')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الرقم', 'Code')}</th><th>{pick('الاسم', 'Name')}</th><th>{pick('ولي الأمر', 'Parent')}</th><th>{pick('الاشتراك', 'Subscription')}</th><th>{pick('مدفوع', 'Paid')}</th><th>{pick('متأخر', 'Due')}</th><th>{pick('التقييم', 'Score')}</th><th>{pick('حضور/غياب', 'Present/absent')}</th><th>{pick('الحالة', 'Status')}</th><th>{pick('الملف', 'File')}</th></tr></thead><tbody>
        {(data?.students || []).map((row) => <tr key={row.id}><td>{row.studentCode}</td><td>{row.user.fullName}</td><td>{row.parentLinks?.map((item: any) => item.parent.user.fullName).join('، ') || '—'}</td><td>{row.subscription ? `${row.subscription.amount} · ${row.subscription.status}` : '—'}</td><td>{row.finance?.paid || '0.000'}</td><td>{row.finance?.due || '0.000'}</td><td>{row.evaluation || '—'}</td><td>{row.attendanceSummary ? `${row.attendanceSummary.present}/${row.attendanceSummary.absent}` : '—'}</td><td>{row.academicStatus}</td><td>
          <Link className="action-btn" href={`/ADMIN/students/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
          <button className="action-btn" onClick={async () => { await act({ action: 'updateStudent', id: row.id, academicStatus: row.academicStatus === 'ACTIVE' ? 'WARNED' : 'ACTIVE' }); await load(); }}>{row.academicStatus === 'ACTIVE' ? pick('تنبيه', 'Warn') : pick('إعادة تفعيل', 'Reactivate')}</button>
        </td></tr>)}
      </tbody></table></div>
    </section>
  </>;
}

function ParentsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ parents: any[] }>('parents');
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('اسم ولي الأمر', 'Parent name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الهاتف', 'Phone')}</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { const result = await act({ action: 'createAccount', role: 'PARENT', ...form }) as { tempPassword: string }; setMessage(pick(`أُنشئ حساب ولي الأمر. كلمة المرور المؤقتة ${result.tempPassword}`, `Parent account created. Temporary password ${result.tempPassword}`)); setForm({ fullName: '', phone: '' }); await load(); }}>{pick('إضافة ولي أمر', 'Add parent')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الاسم', 'Name')}</th><th>{pick('الهاتف', 'Phone')}</th><th>{pick('الأبناء', 'Children')}</th><th>{pick('مدفوع', 'Paid')}</th><th>{pick('متبقي', 'Due')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
        {(data?.parents || []).map((row) => <tr key={row.id}><td>{row.fullName}</td><td>{row.phone}</td><td>{row.children?.map((item: any) => item.name).join('، ') || '—'}</td><td>{row.finance?.paid}</td><td>{row.finance?.due}</td><td>{row.status}</td><td><Link className="action-btn" href={`/ADMIN/parents/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link></td></tr>)}
      </tbody></table></div>
    </section>
  </>;
}

function PeopleBoard({ section }: { section: 'supervisors' }) {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ supervisors: any[] }>(section);
  const [form, setForm] = useState({ fullName: '', phone: '', role: 'ACADEMIC_SUPERVISOR' });
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('الاسم', 'Name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الهاتف', 'Phone')}</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الدور', 'Role')}</span><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="ACADEMIC_SUPERVISOR">{pick('مشرف أكاديمي', 'Academic supervisor')}</option>
          <option value="ADMISSIONS_OFFICER">{pick('موظف قبول', 'Admissions officer')}</option>
          <option value="FINANCE_MANAGER">{pick('مدير مالي', 'Finance manager')}</option>
          <option value="SUPPORT">{pick('دعم', 'Support')}</option>
          <option value="ADMIN">{pick('مدير', 'Admin')}</option>
        </select></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { const result = await act({ action: 'createAccount', ...form }) as { tempPassword: string }; setMessage(pick(`أُنشئ الحساب. كلمة المرور المؤقتة ${result.tempPassword}`, `Account created. Temporary password ${result.tempPassword}`)); await load(); }}>{pick('إضافة مشرف', 'Add supervisor')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الاسم', 'Name')}</th><th>{pick('الهاتف', 'Phone')}</th><th>{pick('الدور', 'Role')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
        {(data?.supervisors || []).map((row) => <tr key={row.id}><td>{row.fullName}</td><td>{row.phone}</td><td>{row.role}</td><td>{row.status}</td><td>
          <Link className="action-btn" href={`/ADMIN/supervisors/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
          <button className="action-btn" onClick={async () => { await act({ action: 'updateAccount', id: row.id, status: row.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }); await load(); }}>{row.status === 'ACTIVE' ? pick('إيقاف', 'Suspend') : pick('تفعيل', 'Activate')}</button>
        </td></tr>)}
      </tbody></table></div>
    </section>
  </>;
}

function TeachersBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ teachers: any[] }>('teachers');
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const appsQuery = useLiveQuery<{ applications: any[] }>('/api/teachers/applications');
  const apps = appsQuery.data?.applications || [];
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('اسم المدرس', 'Teacher name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الهاتف', 'Phone')}</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { const result = await act({ action: 'createAccount', role: 'TEACHER', ...form }) as { tempPassword: string }; setMessage(pick(`أُنشئ حساب المدرس. كلمة المرور المؤقتة ${result.tempPassword}`, `Teacher account created. Temporary password ${result.tempPassword}`)); await load(); }}>{pick('إضافة مدرس', 'Add teacher')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الاسم', 'Name')}</th><th>{pick('الرمز', 'Code')}</th><th>{pick('الطلبة', 'Students')}</th><th>{pick('الاستحقاق', 'Pay')}</th><th>{pick('قبض', 'Paid')}</th><th>{pick('متبقي', 'Remaining')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
        {(data?.teachers || []).map((row) => <tr key={row.id}><td>{row.fullName}</td><td>{row.teacherProfile?.staffCode || '—'}</td><td>{row.studentsCount ?? 0}</td><td>{row.payModel}</td><td>{row.finance?.paid || '0.000'}</td><td>{row.finance?.remaining || '0.000'}</td><td>{row.status}</td><td><Link className="action-btn" href={`/ADMIN/teachers/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link></td></tr>)}
      </tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('طلبات الانضمام', 'Applications')}</h2></div></div>
      {apps.map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.fullName}</strong><small>{row.applicationNumber} · {row.status}</small></div>
        <button className="action-btn" onClick={async () => { await api(`/api/teachers/applications/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'APPROVED' }) }); await appsQuery.load(); }}>{pick('اعتماد', 'Approve')}</button>
      </div>)}
    </section>
  </>;
}

function AccountsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ accounts: any[] }>('accounts');
  const [form, setForm] = useState({ fullName: '', phone: '', role: 'PARENT' });
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('الاسم', 'Name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الهاتف', 'Phone')}</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الدور', 'Role')}</span><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {['PARENT', 'STUDENT', 'TEACHER', 'ACADEMIC_SUPERVISOR', 'ADMIN', 'FINANCE_MANAGER', 'SUPPORT'].map((role) => <option key={role} value={role}>{role}</option>)}
        </select></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { const result = await act({ action: 'createAccount', ...form }) as { tempPassword: string }; setMessage(pick(`أُنشئ الحساب. كلمة المرور المؤقتة ${result.tempPassword}`, `Account created. Temporary password ${result.tempPassword}`)); await load(); }}>{pick('إنشاء حساب', 'Create account')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الاسم', 'Name')}</th><th>{pick('الهاتف', 'Phone')}</th><th>{pick('الدور', 'Role')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
        {(data?.accounts || []).map((row) => <tr key={row.id}><td>{row.fullName}</td><td>{row.phone}</td><td>
          <select value={row.role} onChange={async (e) => { await act({ action: 'updateAccount', id: row.id, role: e.target.value }); await load(); }}>{['STUDENT', 'PARENT', 'TEACHER', 'ACADEMIC_SUPERVISOR', 'ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER', 'SUPPORT', 'ADMISSIONS_OFFICER'].map((role) => <option key={role}>{role}</option>)}</select>
        </td><td>{row.status}</td><td>
          <Link className="action-btn" href={`/ADMIN/accounts/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
          <button className="action-btn" onClick={async () => { await act({ action: 'updateAccount', id: row.id, status: row.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }); await load(); }}>{row.status === 'ACTIVE' ? pick('إيقاف', 'Suspend') : pick('تفعيل', 'Activate')}</button>
        </td></tr>)}
      </tbody></table></div>
    </section>
  </>;
}

function SubscriptionsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ subscriptions: any[]; invoices: any[]; payments: any[] }>('subscriptions');
  return <>
    {error && <div className="form-message">{error}</div>}
    <section className="panel"><div className="panel-head"><div><h2>{pick('الاشتراكات', 'Subscriptions')}</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الطالب', 'Student')}</th><th>{pick('الكورس', 'Course')}</th><th>{pick('المبلغ', 'Amount')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
        {(data?.subscriptions || []).map((row) => <tr key={row.id}><td>{row.student?.user?.fullName}</td><td>{row.courseEnrollment?.course?.title || '—'}</td><td>{String(row.amount)}</td><td>{row.status}</td><td>
          <Link className="action-btn" href={`/ADMIN/subscriptions/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
          <button className="action-btn" onClick={async () => { await act({ action: 'updateSubscription', id: row.id, status: row.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' }); await load(); }}>{row.status === 'ACTIVE' ? pick('إيقاف', 'Pause') : pick('تفعيل', 'Activate')}</button>
        </td></tr>)}
      </tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>{pick('الفواتير', 'Invoices')}</h2></div></div>
      {(data?.invoices || []).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.invoiceNumber}</strong><small>{String(row.total)} · {row.status}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><h2>{pick('المدفوعات', 'Payments')}</h2></div></div>
      {(data?.payments || []).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.reference}</strong><small>{row.student?.user?.fullName || '—'} · {String(row.amount)} · {row.status}</small></div>
        {row.status === 'PENDING' && <button className="action-btn" onClick={async () => { await api('/api/payments/confirm-manual', { method: 'POST', body: JSON.stringify({ reference: row.reference }) }); await load(); }}>{pick('تأكيد', 'Confirm')}</button>}
      </div>)}
    </section>
  </>;
}

function PackagesBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ packages: any[] }>('packages');
  const [form, setForm] = useState({ name: '', price: '0.000', billingCycle: 'MONTHLY', sessionsPerWeek: '2' });
  const [message, setMessage] = useState('');
  return <>
    {(error || message) && <div className="form-message">{error || message}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('اسم الباقة', 'Package name')}</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="form-field"><span>{pick('السعر', 'Price')}</span><input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الدورة', 'Cycle')}</span><select value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}><option value="MONTHLY">{pick('شهري', 'Monthly')}</option><option value="TERM">{pick('فصلي', 'Term')}</option><option value="WEEKLY">{pick('أسبوعي', 'Weekly')}</option><option value="ONCE">{pick('مرة واحدة', 'Once')}</option></select></label>
        <label className="form-field"><span>{pick('حصص الأسبوع', 'Sessions per week')}</span><input value={form.sessionsPerWeek} onChange={(e) => setForm({ ...form, sessionsPerWeek: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await act({ action: 'createPackage', ...form }); setMessage(pick('تم حفظ الباقة.', 'Package saved.')); await load(); }}>{pick('إضافة باقة', 'Add package')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      {(data?.packages || []).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.name}</strong><small>{String(row.price)} {row.currency} · {row.billingCycle} · {row.status} · {row.sessionsPerWeek || '—'} {pick('حصص', 'sessions')}</small></div>
        <Link className="action-btn" href={`/ADMIN/packages/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
        <button className="action-btn" onClick={async () => { await act({ action: 'updatePackage', id: row.id, status: row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }); await load(); }}>{row.status === 'ACTIVE' ? pick('إيقاف', 'Disable') : pick('تفعيل', 'Enable')}</button>
      </div>)}
    </section>
  </>;
}

function SchedulesBoard() {
  const { locale, pick } = useLocale();
  const { data, error, load } = useConsole<{ groups: any[] }>('schedules');
  const [form, setForm] = useState({ groupId: '', dayOfWeek: '0', startTime: '16:00', durationMinutes: '45' });
  const days = locale === 'en' ? DAYS_EN : DAYS_AR;
  const rows = useMemo(() => (data?.groups || []).flatMap((group) => group.schedules.map((schedule: any) => ({ ...schedule, groupName: group.name }))), [data]);
  return <>
    {error && <div className="form-message">{error}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('الحلقة', 'Circle')}</span><select value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value })}><option value="">{pick('اختر حلقة', 'Choose a circle')}</option>{(data?.groups || []).map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
        <label className="form-field"><span>{pick('اليوم', 'Day')}</span><select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>{days.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
        <label className="form-field"><span>{pick('الوقت', 'Time')}</span><input value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></label>
        <label className="form-field"><span>{pick('المدة', 'Duration')}</span><input value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await act({ action: 'createSchedule', ...form }); await load(); }}>{pick('إضافة موعد', 'Add schedule')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الحلقة', 'Circle')}</th><th>{pick('اليوم', 'Day')}</th><th>{pick('الوقت', 'Time')}</th><th>{pick('المدة', 'Duration')}</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}><td><Link href={`/ADMIN/schedules/${row.groupId}`}>{row.groupName}</Link></td><td>{days[row.dayOfWeek]}</td><td>{row.startTime}</td><td>{row.durationMinutes}</td></tr>)}
      </tbody></table></div>
    </section>
  </>;
}

function GroupsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ groups: any[]; teachers: any[]; programs: any[]; levels: any[] }>('groups');
  const [form, setForm] = useState({ name: '', teacherId: '', levelId: '', capacity: '10' });
  return <>
    {error && <div className="form-message">{error}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('اسم الحلقة', 'Circle name')}</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="form-field"><span>{pick('المدرس', 'Teacher')}</span><select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}><option value="">{pick('اختر مدرساً', 'Choose a teacher')}</option>{(data?.teachers || []).map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}</select></label>
        <label className="form-field"><span>{pick('المستوى', 'Level')}</span><select value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value })}><option value="">{pick('بدون مستوى', 'No level')}</option>{(data?.levels || []).map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}</select></label>
        <label className="form-field"><span>{pick('السعة', 'Capacity')}</span><input value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await act({ action: 'createGroup', ...form, programId: data?.programs[0]?.id }); await load(); }}>{pick('إنشاء حلقة', 'Create circle')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      {(data?.groups || []).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.name}</strong><small>{row.teacher?.fullName} · {row.enrollments.length}/{row.capacity} · {row.status}</small></div><Link className="action-btn" href={`/ADMIN/groups/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link></div>)}
    </section>
  </>;
}

function WorkshopsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ workshops: any[]; levels: any[] }>('workshops');
  const [form, setForm] = useState({ title: '', description: '', feeType: 'FREE', price: '0.000', capacity: '20' });
  return <>
    {error && <div className="form-message">{error}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('عنوان الورشة', 'Workshop title')}</span><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الوصف', 'Description')}</span><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الرسوم', 'Fee')}</span><select value={form.feeType} onChange={(e) => setForm({ ...form, feeType: e.target.value })}><option value="FREE">{pick('مجانية', 'Free')}</option><option value="PAID">{pick('مدفوعة', 'Paid')}</option></select></label>
        <label className="form-field"><span>{pick('السعر', 'Price')}</span><input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await act({ action: 'createWorkshop', ...form }); await load(); }}>{pick('إضافة ورشة', 'Add workshop')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      {(data?.workshops || []).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.feeType} · {String(row.price)} · {row.status} · {row.enrollments?.length || 0} {pick('مسجّل', 'enrolled')}</small></div><Link className="action-btn" href={`/ADMIN/workshops/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link></div>)}
    </section>
  </>;
}

function EvaluationsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ assessments: any[]; students: any[]; records: any[] }>('evaluations');
  const [form, setForm] = useState({ studentId: '', assessmentType: 'RECITATION', score: '90', gradeLabel: '' });
  return <>
    {error && <div className="form-message">{error}</div>}
    <section className="panel">
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('الطالب', 'Student')}</span><select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}><option value="">{pick('اختر طالباً', 'Choose a student')}</option>{(data?.students || []).map((student) => <option key={student.id} value={student.id}>{student.user.fullName}</option>)}</select></label>
        <label className="form-field"><span>{pick('النوع', 'Type')}</span><select value={form.assessmentType} onChange={(e) => setForm({ ...form, assessmentType: e.target.value })}><option value="RECITATION">{pick('تلاوة', 'Recitation')}</option><option value="MEMORIZATION">{pick('حفظ', 'Memorisation')}</option><option value="REVISION">{pick('مراجعة', 'Revision')}</option><option value="TAJWEED">{pick('تجويد', 'Tajweed')}</option></select></label>
        <label className="form-field"><span>{pick('الدرجة', 'Score')}</span><input value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} /></label>
        <label className="form-field"><span>{pick('التقدير', 'Grade')}</span><input value={form.gradeLabel} onChange={(e) => setForm({ ...form, gradeLabel: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await act({ action: 'createAssessment', ...form }); await load(); }}>{pick('تسجيل تقييم', 'Record assessment')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      {(data?.assessments || []).map((row) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.student?.user?.fullName} · {row.assessmentType}</strong><small>{row.score ? String(row.score) : '—'} · {row.gradeLabel || ''} · {row.teacher?.fullName || ''}</small></div><Link className="action-btn" href={`/ADMIN/evaluations/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link></div>)}
    </section>
  </>;
}

function ReportsBoard() {
  const { pick } = useLocale();
  const { data, error } = useConsole<{ students: any[]; metrics: Record<string, number> }>('reports');
  return <>
    {error && <div className="form-message">{error}</div>}
    <div className="metrics-grid">
      <div className="metric-card"><strong>{data?.metrics.students ?? 0}</strong><small>{pick('الطلاب', 'Students')}</small></div>
      <div className="metric-card"><strong>{data?.metrics.attendanceRate ?? 0}%</strong><small>{pick('الحضور', 'Attendance')}</small></div>
      <div className="metric-card"><strong>{data?.metrics.assessments ?? 0}</strong><small>{pick('التقييمات', 'Evaluations')}</small></div>
      <div className="metric-card"><strong>{data?.metrics.subscriptions ?? 0}</strong><small>{pick('الاشتراكات', 'Subscriptions')}</small></div>
    </div>
    <div className="callout"><div><strong>{pick('تصدير الكشوفات', 'Export statements')}</strong><p>{pick('CSV وExcel وتقرير قابل للطباعة.', 'CSV, Excel, and a printable report.')}</p></div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><a className="btn btn-primary" href="/api/reports?format=csv">CSV</a><a className="btn btn-secondary" href="/api/reports?format=xls">Excel</a><a className="btn btn-secondary" href="/ADMIN/reports/print" target="_blank" rel="noreferrer">{pick('طباعة', 'Print')}</a></div></div>
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الرقم', 'Code')}</th><th>{pick('الاسم', 'Name')}</th><th>{pick('المستوى', 'Level')}</th><th>{pick('الحلقات', 'Circles')}</th></tr></thead><tbody>
      {(data?.students || []).map((row) => <tr key={row.code}><td>{row.code}</td><td>{row.id ? <Link href={`/ADMIN/students/${row.id}`}>{row.name}</Link> : row.name}</td><td>{row.level || '—'}</td><td>{row.groups || '—'}</td></tr>)}
    </tbody></table></div></section>
  </>;
}

function AdmissionsBoard() {
  const { pick } = useLocale();
  const { data, error, load } = useConsole<{ requests: any[] }>('admissions');
  return <>
    {error && <div className="form-message">{error}</div>}
    <section className="panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الطلب', 'Request')}</th><th>{pick('الطالب', 'Student')}</th><th>{pick('الحالة', 'Status')}</th><th></th></tr></thead><tbody>
      {(data?.requests || []).map((row) => <tr key={row.id}><td>{row.requestNumber}</td><td>{row.studentName}</td><td>{row.status}</td><td>
        <Link className="action-btn" href={`/ADMIN/admissions/${row.id}`}>{pick('فتح الملف', 'Open file')}</Link>
        <button className="action-btn" onClick={async () => { await api(`/api/admissions/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'ACCEPTED' }) }); await load(); }}>{pick('قبول', 'Accept')}</button>
        <button className="action-btn" onClick={async () => { await api(`/api/admissions/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'REJECTED' }) }); await load(); }}>{pick('رفض', 'Reject')}</button>
      </td></tr>)}
    </tbody></table></div></section>
  </>;
}

function SettingsBoard() {
  const { pick } = useLocale();
  const { data } = useLiveQuery<any>('/api/settings');
  const items = data?.integrations || {};
  return <section className="panel">
    <div className="list-row"><div className="list-copy"><strong>LiveKit</strong><small>{items.livekit ? pick('مضبوط', 'Configured') : pick('بانتظار المفاتيح', 'Waiting for keys')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('واتساب', 'WhatsApp')}</strong><small>{items.whatsapp ? pick('مضبوط', 'Configured') : pick('غير مفعّل', 'Not enabled')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('البريد', 'Email')}</strong><small>{items.email ? pick('مضبوط', 'Configured') : pick('غير مفعّل', 'Not enabled')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('الدفع', 'Payments')}</strong><small>{items.thawani ? pick('ثواني جاهز', 'Thawani ready') : (items.payments || 'manual')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('الدخول الموحد', 'Unified login')}</strong><small>{items.bhd ? pick('مضبوط', 'Configured') : pick('غير مفعّل', 'Not enabled')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('المساعد', 'Assistant')}</strong><small>{items.assistant === 'model' ? pick('نموذج خارجي', 'External model') : pick('معرفة محلية', 'Local knowledge')}</small></div></div>
    <div className="list-row"><div className="list-copy"><strong>{pick('الحساب والنظام', 'Account and system')}</strong><small>{pick('إدارة الحسابات والصلاحيات من صفحة الحسابات، وإدارة المحتوى من إدارة الموقع.', 'Manage accounts and permissions from Accounts, and site content from Website.')}</small></div></div>
  </section>;
}

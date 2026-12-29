'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, CalendarDays, ChartNoAxesCombined, BookOpen,
  ClipboardCheck, GraduationCap, Settings, Bell, Search, Menu, X,
  LogOut, CircleHelp, ShieldCheck, BookMarked, Award, UserRoundCheck,
  Layers3, FileText, ChevronLeft, type LucideIcon
} from 'lucide-react';
import { Brand } from './brand';

type Role = 'parent' | 'student' | 'teacher' | 'admin';
type NavItem = { label: string; href: string; icon: LucideIcon };

const navByRole: Record<Role, { label: string; items: NavItem[]; secondary: NavItem[] }> = {
  parent: {
    label: 'بوابة ولي الأمر',
    items: [
      { label: 'الرئيسية', href: '/parent', icon: LayoutDashboard },
      { label: 'أبنائي', href: '/parent/children', icon: Users },
      { label: 'الورد اليومي', href: '/parent/wird', icon: BookOpen },
      { label: 'جدول الحلقات', href: '/parent/schedule', icon: CalendarDays },
      { label: 'التقارير والتقييمات', href: '/parent/reports', icon: ChartNoAxesCombined },
      { label: 'الواجبات', href: '/parent/homework', icon: FileText },
      { label: 'الأعذار والإنذارات', href: '/parent/discipline', icon: ClipboardCheck },
      { label: 'الرسوم والاشتراكات', href: '/parent/fees', icon: BookMarked },
      { label: 'الدعم والرسائل', href: '/parent/support', icon: CircleHelp },
    ],
    secondary: [{ label: 'الإعدادات', href: '/parent/settings', icon: Settings }],
  },
  student: {
    label: 'بوابة الطالب',
    items: [
      { label: 'الرئيسية', href: '/student', icon: LayoutDashboard },
      { label: 'الورد اليومي', href: '/student/wird', icon: BookOpen },
      { label: 'رفيق التسميع', href: '/student/companion', icon: Users },
      { label: 'مجموعاتي', href: '/student/my-groups', icon: Layers3 },
      { label: 'الواجبات', href: '/student/homework', icon: FileText },
      { label: 'اختيار المستوى', href: '/student/level', icon: GraduationCap },
      { label: 'خطة الحفظ والمراجعة', href: '/student/plan', icon: BookOpen },
      { label: 'الأعذار والإنذارات', href: '/student/discipline', icon: ClipboardCheck },
      { label: 'الدعم والرسائل', href: '/student/support', icon: CircleHelp },
      { label: 'إنجازاتي وشهاداتي', href: '/student/achievements', icon: Award },
    ],
    secondary: [{ label: 'الإعدادات', href: '/student/settings', icon: Settings }],
  },
  teacher: {
    label: 'بوابة المعلم',
    items: [
      { label: 'الرئيسية', href: '/teacher', icon: LayoutDashboard },
      { label: 'مجموعاتي', href: '/teacher/groups', icon: Users },
      { label: 'الحضور والغياب', href: '/teacher/attendance', icon: UserRoundCheck },
      { label: 'مراجعة الورد', href: '/teacher/wird', icon: BookOpen },
      { label: 'الأعذار والانضباط', href: '/teacher/discipline', icon: Award },
      { label: 'التقييمات والتسميع', href: '/teacher/evaluations', icon: ClipboardCheck },
      { label: 'الواجبات', href: '/teacher/homework', icon: FileText },
      { label: 'الدعم والرسائل', href: '/teacher/support', icon: CircleHelp },
    ],
    secondary: [{ label: 'الإعدادات', href: '/teacher/settings', icon: Settings }],
  },
  admin: {
    label: 'الإدارة العليا',
    items: [
      { label: 'لوحة المؤشرات', href: '/admin', icon: LayoutDashboard },
      { label: 'المستخدمون والصلاحيات', href: '/admin/users', icon: Users },
      { label: 'طلبات المعلمين', href: '/admin/teacher-applications', icon: GraduationCap },
      { label: 'المدفوعات والاشتراكات', href: '/admin/finance', icon: BookMarked },
      { label: 'التحفيز والانضباط', href: '/admin/engagement', icon: Award },
      { label: 'المستويات والكورسات', href: '/admin/academic', icon: BookOpen },
      { label: 'التسكين الذكي', href: '/admin/placement', icon: Layers3 },
      { label: 'التقارير والتحليلات', href: '/admin/reports', icon: ChartNoAxesCombined },
    ],
    secondary: [{ label: 'إعدادات النظام', href: '/admin/settings', icon: Settings }],
  },
};

const roleNames: Record<Role, string> = {
  parent: 'ولي أمر', student: 'طالب', teacher: 'معلم', admin: 'مدير النظام'
};

export function DashboardShell({
  role, activePath, title, subtitle, userName, children,
}: {
  role: Role; activePath: string; title: string; subtitle: string; userName: string; children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [notices, setNotices] = useState<{ id: string; title: string; body: string; readAt: string | null }[]>([]);
  const nav = navByRole[role];
  const unread = notices.filter((item) => !item.readAt).length;

  useEffect(() => {
    fetch('/api/notifications').then((response) => response.json()).then((data) => {
      if (Array.isArray(data.notifications)) setNotices(data.notifications);
    }).catch(() => undefined);
  }, []);

  return (
    <div className="portal-layout">
      <aside className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Brand light />
          <button className="icon-button mobile-sidebar-toggle" onClick={() => setSidebarOpen(false)} aria-label="إغلاق القائمة" style={{ display: 'none', background: 'rgba(255,255,255,.08)', color: '#fff', borderColor: 'rgba(255,255,255,.12)' }}><X size={17} /></button>
        </div>
        <div className="sidebar-label">القائمة الرئيسية</div>
        <nav className="sidebar-nav">
          {nav.items.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.href || (item.href !== `/${role}` && activePath.startsWith(`${item.href}/`));
            return <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)} className={`sidebar-link ${isActive ? 'active' : ''}`}><Icon size={16} /><span>{item.label}</span>{isActive && <ChevronLeft size={14} style={{ marginRight: 'auto' }} />}</Link>;
          })}
        </nav>
        <div className="sidebar-label">الحساب والنظام</div>
        <nav className="sidebar-nav">
          {nav.secondary.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)} className={`sidebar-link ${activePath === item.href ? 'active' : ''}`}><Icon size={16} /><span>{item.label}</span></Link>; })}
          <button className="sidebar-link" onClick={async () => { const response = await fetch('/api/auth/logout', { method: 'POST' }); const body = await response.json().catch(() => ({})); window.location.href = body.redirectTo || '/api/auth/bhd/logout'; }}><LogOut size={16} /><span>تسجيل الخروج</span></button>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help"><b><CircleHelp size={13} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 5 }} /> تحتاج إلى مساعدة؟</b><p>فريق الدعم جاهز لمساعدتك في استخدام المنصة.</p><a href="mailto:support@academy-mudrik.om">تواصل مع الدعم ←</a></div>
      </aside>

      <main className="portal-main">
        <header className="portal-topbar">
          <div className="topbar-right">
            <button className="icon-button mobile-sidebar-toggle" onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة"><Menu size={18} /></button>
            <div className="breadcrumbs"><span>أكاديمية مدرك</span><ChevronLeft size={12} /><strong>{nav.label}</strong></div>
          </div>
          <div className="topbar-left">
            <label className="searchbox"><Search size={14} /><input placeholder="ابحث في المنصة..." aria-label="البحث" /></label>
            <div style={{ position: 'relative' }}>
              <button className="icon-button" aria-label="الإشعارات" onClick={() => setNoticeOpen(!noticeOpen)}><Bell size={16} />{unread > 0 && <span className="notification-dot" />}</button>
              {noticeOpen && <div className="notice-panel"><strong>الإشعارات</strong>{notices.length ? notices.slice(0, 8).map((item) => <button key={item.id} className="notice-item" onClick={async () => { await fetch('/api/notifications', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: item.id }) }); setNotices((current) => current.map((row) => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row)); }}><b>{item.title}</b><small>{item.body}</small></button>) : <p>لا توجد إشعارات جديدة.</p>}</div>}
            </div>
            <div data-bhd-launcher data-locale="ar" />
            <div className="user-menu"><span className="avatar">{userName.slice(0, 1)}</span><div><strong>{userName}</strong><small>{roleNames[role]}</small></div></div>
          </div>
        </header>
        <div className="portal-content">
          <div className="page-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            <div className="date-chip"><CalendarDays size={13} /> توقيت مسقط</div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

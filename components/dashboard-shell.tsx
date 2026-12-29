'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, CalendarDays, ChartNoAxesCombined, BookOpen,
  ClipboardCheck, GraduationCap, Settings, Bell, Search, Menu, X,
  LogOut, CircleHelp, BookMarked, Award, UserRoundCheck,
  Layers3, FileText, ChevronLeft, type LucideIcon
} from 'lucide-react';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { useLocale } from './locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';

type Role = 'parent' | 'student' | 'teacher' | 'admin';
type NavItem = { label: MessageKey; href: string; icon: LucideIcon };

const navByRole: Record<Role, { label: MessageKey; items: NavItem[]; secondary: NavItem[] }> = {
  parent: {
    label: 'parentPortal',
    items: [
      { label: 'navHome', href: '/parent', icon: LayoutDashboard },
      { label: 'navChildren', href: '/parent/children', icon: Users },
      { label: 'navWird', href: '/parent/wird', icon: BookOpen },
      { label: 'navSchedule', href: '/parent/schedule', icon: CalendarDays },
      { label: 'navReports', href: '/parent/reports', icon: ChartNoAxesCombined },
      { label: 'navHomework', href: '/parent/homework', icon: FileText },
      { label: 'navDiscipline', href: '/parent/discipline', icon: ClipboardCheck },
      { label: 'navFees', href: '/parent/fees', icon: BookMarked },
      { label: 'navSupport', href: '/parent/support', icon: CircleHelp },
    ],
    secondary: [{ label: 'navSettings', href: '/parent/settings', icon: Settings }],
  },
  student: {
    label: 'studentPortal',
    items: [
      { label: 'navHome', href: '/student', icon: LayoutDashboard },
      { label: 'navWird', href: '/student/wird', icon: BookOpen },
      { label: 'navCompanion', href: '/student/companion', icon: Users },
      { label: 'navMyGroups', href: '/student/my-groups', icon: Layers3 },
      { label: 'navHomework', href: '/student/homework', icon: FileText },
      { label: 'navLevel', href: '/student/level', icon: GraduationCap },
      { label: 'navPlan', href: '/student/plan', icon: BookOpen },
      { label: 'navDiscipline', href: '/student/discipline', icon: ClipboardCheck },
      { label: 'navSupport', href: '/student/support', icon: CircleHelp },
      { label: 'navAchievements', href: '/student/achievements', icon: Award },
    ],
    secondary: [{ label: 'navSettings', href: '/student/settings', icon: Settings }],
  },
  teacher: {
    label: 'teacherPortal',
    items: [
      { label: 'navHome', href: '/teacher', icon: LayoutDashboard },
      { label: 'navGroups', href: '/teacher/groups', icon: Users },
      { label: 'navAttendance', href: '/teacher/attendance', icon: UserRoundCheck },
      { label: 'navWirdReview', href: '/teacher/wird', icon: BookOpen },
      { label: 'navTeacherDiscipline', href: '/teacher/discipline', icon: Award },
      { label: 'navEvaluations', href: '/teacher/evaluations', icon: ClipboardCheck },
      { label: 'navHomework', href: '/teacher/homework', icon: FileText },
      { label: 'navSupport', href: '/teacher/support', icon: CircleHelp },
    ],
    secondary: [{ label: 'navSettings', href: '/teacher/settings', icon: Settings }],
  },
  admin: {
    label: 'adminPortal',
    items: [
      { label: 'navAdminHome', href: '/admin', icon: LayoutDashboard },
      { label: 'navUsers', href: '/admin/users', icon: Users },
      { label: 'navTeacherApps', href: '/admin/teacher-applications', icon: GraduationCap },
      { label: 'navFinance', href: '/admin/finance', icon: BookMarked },
      { label: 'navEngagement', href: '/admin/engagement', icon: Award },
      { label: 'navAcademic', href: '/admin/academic', icon: BookOpen },
      { label: 'navPlacement', href: '/admin/placement', icon: Layers3 },
      { label: 'navAdminReports', href: '/admin/reports', icon: ChartNoAxesCombined },
    ],
    secondary: [{ label: 'navAdminSettings', href: '/admin/settings', icon: Settings }],
  },
};

const roleNames: Record<Role, MessageKey> = {
  parent: 'parent', student: 'student', teacher: 'teacher', admin: 'admin'
};

export function DashboardShell({
  role, activePath, title, subtitle, userName, children,
}: {
  role: Role; activePath: string; title: string; subtitle: string; userName: string; children: React.ReactNode;
}) {
  const { locale, t } = useLocale();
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
          <button className="icon-button mobile-sidebar-toggle" onClick={() => setSidebarOpen(false)} aria-label={t('closeMenu')} style={{ display: 'none', background: 'rgba(255,255,255,.08)', color: '#fff', borderColor: 'rgba(255,255,255,.12)' }}><X size={17} /></button>
        </div>
        <div className="sidebar-label">{t('menuMain')}</div>
        <nav className="sidebar-nav">
          {nav.items.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.href || (item.href !== `/${role}` && activePath.startsWith(`${item.href}/`));
            return <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)} className={`sidebar-link ${isActive ? 'active' : ''}`}><Icon size={16} /><span>{t(item.label)}</span>{isActive && <ChevronLeft size={14} style={{ marginInlineStart: 'auto', transform: locale === 'en' ? 'scaleX(-1)' : undefined }} />}</Link>;
          })}
        </nav>
        <div className="sidebar-label">{t('menuAccount')}</div>
        <nav className="sidebar-nav">
          {nav.secondary.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)} className={`sidebar-link ${activePath === item.href ? 'active' : ''}`}><Icon size={16} /><span>{t(item.label)}</span></Link>; })}
          <button className="sidebar-link" onClick={async () => { const response = await fetch('/api/auth/logout', { method: 'POST' }); const body = await response.json().catch(() => ({})); window.location.href = body.redirectTo || '/api/auth/bhd/logout'; }}><LogOut size={16} /><span>{t('logout')}</span></button>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help"><b><CircleHelp size={13} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 5 }} /> {t('helpTitle')}</b><p>{t('helpText')}</p><a href="mailto:support@academy-mudrik.om">{t('helpLink')}</a></div>
      </aside>

      <main className="portal-main">
        <header className="portal-topbar">
          <div className="topbar-right">
            <button className="icon-button mobile-sidebar-toggle" onClick={() => setSidebarOpen(true)} aria-label={t('openMenu')}><Menu size={18} /></button>
            <div className="breadcrumbs"><span>{t('academy')}</span><ChevronLeft size={12} style={{ transform: locale === 'en' ? 'scaleX(-1)' : undefined }} /><strong>{t(nav.label)}</strong></div>
          </div>
          <div className="topbar-left">
            <label className="searchbox"><Search size={14} /><input placeholder={t('search')} aria-label={t('searchAria')} /></label>
            <LanguageSwitcher />
            <div style={{ position: 'relative' }}>
              <button className="icon-button" aria-label={t('notices')} onClick={() => setNoticeOpen(!noticeOpen)}><Bell size={16} />{unread > 0 && <span className="notification-dot" />}</button>
              {noticeOpen && <div className="notice-panel"><strong>{t('notices')}</strong>{notices.length ? notices.slice(0, 8).map((item) => <button key={item.id} className="notice-item" onClick={async () => { await fetch('/api/notifications', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: item.id }) }); setNotices((current) => current.map((row) => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row)); }}><b>{item.title}</b><small>{item.body}</small></button>) : <p>{t('noticesEmpty')}</p>}</div>}
            </div>
            <div data-bhd-launcher data-locale={locale} />
            <div className="user-menu"><span className="avatar">{userName.slice(0, 1)}</span><div><strong>{userName}</strong><small>{t(roleNames[role])}</small></div></div>
          </div>
        </header>
        <div className="portal-content">
          <div className="page-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            <div className="date-chip"><CalendarDays size={13} /> {t('muscatTime')}</div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

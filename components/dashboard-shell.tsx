'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState } from 'react';
import { prefetchApi, prefetchIdle } from '@/lib/api-client';
import { HREF_PREFETCH, ROLE_PREFETCH } from '@/lib/prefetch-map';
import { useLiveQuery } from '@/lib/use-live-query';
import {
  LayoutDashboard, Users, CalendarDays, ChartNoAxesCombined, BookOpen,
  ClipboardCheck, GraduationCap, Settings, Bell, Search, Menu, X,
  LogOut, CircleHelp, BookMarked, Award, UserRoundCheck,
  Layers3, FileText, ChevronLeft, Landmark, type LucideIcon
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
      { label: 'navAdminHome', href: '/ADMIN', icon: LayoutDashboard },
      { label: 'navWebsite', href: '/ADMIN/website', icon: Landmark },
      { label: 'navStudents', href: '/ADMIN/students', icon: Users },
      { label: 'navParents', href: '/ADMIN/parents', icon: Users },
      { label: 'navSupervisors', href: '/ADMIN/supervisors', icon: UserRoundCheck },
      { label: 'navTeachersAdmin', href: '/ADMIN/teachers', icon: GraduationCap },
      { label: 'navAccounts', href: '/ADMIN/accounts', icon: Users },
      { label: 'navSubscriptions', href: '/ADMIN/subscriptions', icon: BookMarked },
      { label: 'navPackages', href: '/ADMIN/packages', icon: Layers3 },
      { label: 'navSchedules', href: '/ADMIN/schedules', icon: CalendarDays },
      { label: 'navGroupsAdmin', href: '/ADMIN/groups', icon: BookOpen },
      { label: 'navWorkshops', href: '/ADMIN/workshops', icon: BookMarked },
      { label: 'navEvaluationsAdmin', href: '/ADMIN/evaluations', icon: ClipboardCheck },
      { label: 'navAdminReports', href: '/ADMIN/reports', icon: ChartNoAxesCombined },
      { label: 'navAdmissions', href: '/ADMIN/admissions', icon: FileText },
    ],
    secondary: [{ label: 'navAdminSettings', href: '/ADMIN/settings', icon: Settings }],
  },
};

const roleNames: Record<Role, MessageKey> = {
  parent: 'parent', student: 'student', teacher: 'teacher', admin: 'admin'
};

type Chrome = { title: string; subtitle: string; userName: string; activePath: string };
const SetChromeContext = createContext<((chrome: Chrome) => void) | null>(null);
const PortalMountedContext = createContext(false);

export function PortalFrame({ role, children }: { role: Role; children: React.ReactNode }) {
  const [chrome, setChrome] = useState<Chrome>({ title: '', subtitle: '', userName: '', activePath: role === 'admin' ? '/ADMIN' : `/${role}` });
  return (
    <SetChromeContext.Provider value={setChrome}>
      <PortalMountedContext.Provider value={true}>
        <ShellChrome role={role} activePath={chrome.activePath} title={chrome.title} subtitle={chrome.subtitle} userName={chrome.userName || ' '}>
          {children}
        </ShellChrome>
      </PortalMountedContext.Provider>
    </SetChromeContext.Provider>
  );
}

export function DashboardShell({
  role, activePath, title, subtitle, userName, children,
}: {
  role: Role; activePath: string; title: string; subtitle: string; userName: string; children: React.ReactNode;
}) {
  const mounted = useContext(PortalMountedContext);
  const setChrome = useContext(SetChromeContext);

  useEffect(() => {
    if (!mounted || !setChrome) return;
    setChrome({ title, subtitle, userName, activePath });
  }, [mounted, setChrome, title, subtitle, userName, activePath]);

  if (mounted) return <>{children}</>;
  return <ShellChrome role={role} activePath={activePath} title={title} subtitle={subtitle} userName={userName}>{children}</ShellChrome>;
}

function ShellChrome({
  role, activePath, title, subtitle, userName, children,
}: {
  role: Role; activePath: string; title: string; subtitle: string; userName: string; children: React.ReactNode;
}) {
  const { locale, t } = useLocale();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const { data: noticeData, load: reloadNotices } = useLiveQuery<{ notifications: { id: string; title: string; body: string; readAt: string | null }[] }>('/api/notifications');
  const notices = noticeData?.notifications || [];
  const nav = navByRole[role];
  const unread = notices.filter((item) => !item.readAt).length;

  useEffect(() => {
    prefetchIdle(ROLE_PREFETCH[role] || []);
    const onOver = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest('a');
      const href = link?.getAttribute('href') || '';
      (HREF_PREFETCH[href] || []).forEach((path) => prefetchApi(path));
      const record = href.match(/^\/ADMIN\/([^/]+)\/([^/]+)$/);
      if (record) prefetchApi(`/api/admin/console?section=${record[1]}&id=${record[2]}`);
    };
    document.addEventListener('mouseover', onOver);
    return () => document.removeEventListener('mouseover', onOver);
  }, [role]);

  return (
    <div className="portal-layout">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label={t('closeMenu')} onClick={() => setSidebarOpen(false)} />}
      <aside className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <Brand light />
          <button className="icon-button mobile-sidebar-toggle sidebar-close" onClick={() => setSidebarOpen(false)} aria-label={t('closeMenu')}><X size={17} /></button>
        </div>
        <div className="sidebar-label">{t('menuMain')}</div>
        <nav className="sidebar-nav">
          {nav.items.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.href || (item.href !== `/${role}` && activePath.startsWith(`${item.href}/`));
            return <Link key={item.href} href={item.href} prefetch onMouseEnter={() => (HREF_PREFETCH[item.href] || []).forEach((path) => prefetchApi(path))} onClick={() => setSidebarOpen(false)} className={`sidebar-link ${isActive ? 'active' : ''}`}><Icon size={16} /><span>{t(item.label)}</span>{isActive && <ChevronLeft size={14} style={{ marginInlineStart: 'auto', transform: locale === 'en' ? 'scaleX(-1)' : undefined }} />}</Link>;
          })}
        </nav>
        <div className="sidebar-label">{t('menuAccount')}</div>
        <nav className="sidebar-nav">
          {nav.secondary.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} prefetch onMouseEnter={() => (HREF_PREFETCH[item.href] || []).forEach((path) => prefetchApi(path))} onClick={() => setSidebarOpen(false)} className={`sidebar-link ${activePath === item.href ? 'active' : ''}`}><Icon size={16} /><span>{t(item.label)}</span></Link>; })}
          <button className="sidebar-link" onClick={async () => { const response = await fetch('/api/auth/logout', { method: 'POST' }); const body = await response.json().catch(() => ({})); window.location.href = body.redirectTo || '/api/auth/bhd/logout'; }}><LogOut size={16} /><span>{t('logout')}</span></button>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help"><b><CircleHelp size={13} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 5 }} /> {t('helpTitle')}</b><p>{t('helpText')}</p><a href="mailto:support@academy-mudrik.om">{t('helpLink')}</a></div>
      </aside>

      <main className="portal-main">
        <header className="portal-topbar">
          <div className="topbar-right">
            <button className="icon-button mobile-sidebar-toggle" onClick={() => setSidebarOpen(true)} aria-label={t('openMenu')}><Menu size={18} /></button>
            <div className="breadcrumbs"><span className="crumb-root">{t('academy')}</span><ChevronLeft className="crumb-sep" size={12} style={{ transform: locale === 'en' ? 'scaleX(-1)' : undefined }} /><strong>{t(nav.label)}</strong></div>
          </div>
          <div className="topbar-left">
            <label className="searchbox"><Search size={14} /><input placeholder={t('search')} aria-label={t('searchAria')} /></label>
            <LanguageSwitcher />
            <div className="notice-wrap">
              <button className="icon-button" aria-label={t('notices')} onClick={() => setNoticeOpen(!noticeOpen)}><Bell size={16} />{unread > 0 && <span className="notification-dot" />}</button>
              {noticeOpen && <div className="notice-panel"><strong>{t('notices')}</strong>{notices.length ? notices.slice(0, 8).map((item) => <button key={item.id} className="notice-item" onClick={async () => { await fetch('/api/notifications', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: item.id }) }); await reloadNotices(); }}><b>{item.title}</b><small>{item.body}</small></button>) : <p>{t('noticesEmpty')}</p>}</div>}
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

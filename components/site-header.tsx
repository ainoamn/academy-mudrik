'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { prefetchApi } from '@/lib/api-client';
import { HREF_PREFETCH, PUBLIC_PREFETCH } from '@/lib/prefetch-map';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { useLocale } from './locale-provider';

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { locale, t } = useLocale();
  const close = () => setOpen(false);
  useEffect(() => { PUBLIC_PREFETCH.forEach((path) => prefetchApi(path)); }, []);
  const warm = (href: string) => { (HREF_PREFETCH[href] || []).forEach((path) => prefetchApi(path)); };
  return (
    <>
      <div className="topline" />
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <nav className={`main-nav ${open ? 'open' : ''}`} aria-label={t('mainNav')}>
            <Link href="/#about" onClick={close}>{t('navAbout')}</Link>
            <Link href="/levels" onClick={close} onMouseEnter={() => warm('/levels')}>{t('navLevels')}</Link>
            <Link href="/courses" onClick={close} onMouseEnter={() => warm('/courses')}>{t('navCourses')}</Link>
            <Link href="/teachers" onClick={close} onMouseEnter={() => warm('/teachers')}>{t('navTeachers')}</Link>
            <Link href="/news" onClick={close} onMouseEnter={() => warm('/news')}>{t('navNews')}</Link>
            <Link href="/how-to-register" onClick={close}>{t('navHow')}</Link>
            <Link href="/faq" onClick={close}>{t('navFaq')}</Link>
            <Link href="/assistant" onClick={close}>{t('navAssistant')}</Link>
            <Link href="/#contact" onClick={close}>{t('navContact')}</Link>
          </nav>
          <div className="header-actions">
            <LanguageSwitcher />
            <div data-bhd-launcher data-locale={locale} />
            <Link className="btn btn-secondary" href="/login">{t('login')}</Link>
            <Link className="btn btn-primary header-cta" href="/admissions">{t('startRegister')} <ArrowLeft size={15} /></Link>
            <button className="icon-button menu-toggle" aria-label={open ? t('closeMenu') : t('openMenu')} onClick={() => setOpen(!open)}>
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

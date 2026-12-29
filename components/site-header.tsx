'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { useLocale } from './locale-provider';

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { locale, t } = useLocale();
  const close = () => setOpen(false);
  return (
    <>
      <div className="topline" />
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <nav className={`main-nav ${open ? 'open' : ''}`} aria-label={t('mainNav')}>
            <a href="/#about" onClick={close}>{t('navAbout')}</a>
            <a href="/levels" onClick={close}>{t('navLevels')}</a>
            <a href="/courses" onClick={close}>{t('navCourses')}</a>
            <a href="/teachers" onClick={close}>{t('navTeachers')}</a>
            <a href="/news" onClick={close}>{t('navNews')}</a>
            <a href="/how-to-register" onClick={close}>{t('navHow')}</a>
            <a href="/faq" onClick={close}>{t('navFaq')}</a>
            <a href="/assistant" onClick={close}>{t('navAssistant')}</a>
            <a href="/#contact" onClick={close}>{t('navContact')}</a>
          </nav>
          <div className="header-actions">
            <LanguageSwitcher />
            <div data-bhd-launcher data-locale={locale} />
            <Link className="btn btn-secondary" href="/login">{t('login')}</Link>
            <Link className="btn btn-primary" href="/admissions">{t('startRegister')} <ArrowLeft size={15} /></Link>
            <button className="icon-button menu-toggle" aria-label={open ? t('closeMenu') : t('openMenu')} onClick={() => setOpen(!open)}>
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Brand } from './brand';

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <div className="topline" />
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <nav className={`main-nav ${open ? 'open' : ''}`} aria-label="التنقل الرئيسي">
            <a href="/#about" onClick={close}>عن الأكاديمية</a>
            <a href="/levels" onClick={close}>المستويات التعليمية</a>
            <a href="/courses" onClick={close}>الكورسات</a>
            <a href="/teachers" onClick={close}>هيئة التدريس</a>
            <a href="/news" onClick={close}>الأخبار</a>
            <a href="/how-to-register" onClick={close}>طريقة التسجيل</a>
            <a href="/faq" onClick={close}>الأسئلة الشائعة</a>
            <a href="/#features" onClick={close}>مميزات المنصة</a>
            <a href="/#contact" onClick={close}>تواصل معنا</a>
          </nav>
          <div className="header-actions">
            <div data-bhd-launcher data-locale="ar" />
            <Link className="btn btn-secondary" href="/login">تسجيل الدخول</Link>
            <Link className="btn btn-primary" href="/admissions">ابدأ التسجيل <ArrowLeft size={15} /></Link>
            <button className="icon-button menu-toggle" aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'} onClick={() => setOpen(!open)}>
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

'use client';

import Link from 'next/link';
import {
  ArrowLeft, BookOpen, CalendarCheck, ChartNoAxesCombined, ShieldCheck,
  Users, GraduationCap, ClipboardCheck, FileBadge, BellRing,
  Landmark, Sparkles, HeartHandshake, BookMarked, LibraryBig,
  CheckCircle2, Globe2, ChevronLeft
} from 'lucide-react';
import { Brand } from './brand';
import { LogoMark } from './logo-mark';
import { SiteHeader } from './site-header';
import { useLocale } from './locale-provider';
import { landingFeatures, landingPrograms, landingSteps } from '@/lib/i18n/messages';

const programIcons = [BookOpen, GraduationCap, BookMarked, LibraryBig];
const featureIcons = [Users, CalendarCheck, ChartNoAxesCombined, ShieldCheck, BellRing, FileBadge];

export function LandingPage() {
  const { locale, t } = useLocale();
  const programs = landingPrograms[locale];
  const features = landingFeatures[locale];
  const steps = landingSteps[locale];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" /> {t('heroEyebrow')}</span>
              <h1>{t('heroTitle1')}<br /><em>{t('heroTitle2')}</em><br />{t('heroTitle3')}</h1>
              <p className="lead">{t('heroLead')}</p>
              <div className="hero-buttons">
                <Link href="/levels" className="btn btn-secondary">{t('exploreLevels')}</Link>
                <Link href="/admissions" className="btn btn-primary">{t('startJourney')} <ArrowLeft size={15} /></Link>
                <Link href="/login" className="btn btn-secondary">{t('enterPlatform')}</Link>
              </div>
              <div className="hero-note">
                <span><CheckCircle2 size={14} /> {t('heroNote1')}</span>
                <span><ShieldCheck size={14} /> {t('heroNote2')}</span>
                <span><Globe2 size={14} /> {t('heroNote3')}</span>
              </div>
            </div>
            <div className="hero-art" aria-label={t('identityAria')}>
              <div className="arch-card">
                <div className="arch-inner">
                  <div className="arch-seal"><LogoMark variant="light" title={t('academy')} /></div>
                  <strong>{t('academy')}</strong>
                  <small>{t('tagline')}</small>
                </div>
              </div>
              <div className="floating-note one">
                <span className="float-icon"><BookOpen size={18} /></span>
                <span><b>{t('floatPlan')}</b><small>{t('floatPlanSub')}</small></span>
              </div>
              <div className="floating-note two">
                <span className="float-icon"><HeartHandshake size={18} /></span>
                <span><b>{t('floatFamily')}</b><small>{t('floatFamilySub')}</small></span>
              </div>
            </div>
          </div>
        </section>

        <div className="container">
          <div className="trust-row">
            <div className="trust-item"><span className="iconbox"><BookOpen size={19} /></span><span><strong>{t('trust1')}</strong><small>{t('trust1s')}</small></span></div>
            <div className="trust-item"><span className="iconbox"><Users size={19} /></span><span><strong>{t('trust2')}</strong><small>{t('trust2s')}</small></span></div>
            <div className="trust-item"><span className="iconbox"><ClipboardCheck size={19} /></span><span><strong>{t('trust3')}</strong><small>{t('trust3s')}</small></span></div>
            <div className="trust-item"><span className="iconbox"><ShieldCheck size={19} /></span><span><strong>{t('trust4')}</strong><small>{t('trust4s')}</small></span></div>
          </div>
        </div>

        <section className="section section-white" id="about">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">{t('aboutKicker')}</span>
              <h2>{t('aboutTitle')}</h2>
              <p>{t('aboutText')}</p>
            </div>
            <div className="cards-grid">
              <article className="feature-card"><div className="card-icon"><Landmark size={22} /></div><h3>{t('roots')}</h3><p>{t('rootsText')}</p></article>
              <article className="feature-card"><div className="card-icon"><HeartHandshake size={22} /></div><h3>{t('care')}</h3><p>{t('careText')}</p></article>
              <article className="feature-card"><div className="card-icon"><Sparkles size={22} /></div><h3>{t('growth')}</h3><p>{t('growthText')}</p></article>
            </div>
          </div>
        </section>

        <section className="section" id="programs">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">{t('programsKicker')}</span>
              <h2>{t('programsTitle')}</h2>
              <p>{t('programsText')}</p>
            </div>
            <div className="cards-grid">
              {programs.map((p, index) => {
                const Icon = programIcons[index];
                return <article className="program-card" key={p.title}><span className="program-tag">{p.tag}</span><div className="card-icon"><Icon size={22} /></div><h3>{p.title}</h3><p>{p.text}</p><Link href="/levels" className="arrow-link">{t('levelDetails')} <ChevronLeft size={14} /></Link></article>;
              })}
            </div>
          </div>
        </section>

        <section className="section section-white" id="features">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">{t('featuresKicker')}</span>
              <h2>{t('featuresTitle')}</h2>
              <p>{t('featuresText')}</p>
            </div>
            <div className="cards-grid">
              {features.map((f, index) => { const Icon = featureIcons[index]; return <article className="feature-card" key={f.title}><div className="card-icon"><Icon size={22} /></div><h3>{f.title}</h3><p>{f.text}</p></article>; })}
            </div>
          </div>
        </section>

        <section className="section" id="journey">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">{t('journeyKicker')}</span>
              <h2>{t('journeyTitle')}</h2>
              <p>{t('journeyText')}</p>
            </div>
            <div className="steps-grid">
              {steps.map(([title, text], i) => <div className="step-card" key={title}><div className="step-number">{`0${i + 1}`}</div><h3>{title}</h3><p>{text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="section section-white" id="contact">
          <div className="container">
            <div className="cta-band">
              <div><h2>{t('ctaTitle')}</h2><p>{t('ctaText')}</p></div>
              <Link className="btn" href="/teachers/apply">{t('joinTeacher')}</Link>
              <Link className="btn" href="/admissions">{t('registerAcademy')} <ArrowLeft size={15} /></Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div><Brand light /><p className="footer-about">{t('footerAbout')}</p></div>
            <div className="footer-col"><h4>{t('footerAcademy')}</h4><Link href="/#about">{t('navAbout')}</Link><Link href="/#programs">{t('footerPrograms')}</Link><Link href="/teachers">{t('navTeachers')}</Link><Link href="/news">{t('navNews')}</Link></div>
            <div className="footer-col"><h4>{t('footerPortals')}</h4><Link href="/login">{t('login')}</Link><Link href="/ADMIN">{t('adminEntry')}</Link><Link href="/levels">{t('footerLevels')}</Link><Link href="/teachers/apply">{t('footerJoinTeacher')}</Link><Link href="/parent">{t('footerParent')}</Link><Link href="/student/my-groups">{t('footerStudent')}</Link></div>
            <div className="footer-col"><h4>{t('footerHelp')}</h4><Link href="/how-to-register">{t('navHow')}</Link><Link href="/admissions/status">{t('footerStatus')}</Link><Link href="/faq">{t('navFaq')}</Link><Link href="/terms">{t('footerTerms')}</Link><Link href="/privacy">{t('footerPrivacy')}</Link><Link href="/assistant">{t('navAssistant')}</Link><a href="mailto:info@academy-mudrik.om">{t('navContact')}</a></div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} {t('academy')}. {t('footerRights')}</span><span>{t('footerCountry')}</span></div>
        </div>
      </footer>
    </>
  );
}

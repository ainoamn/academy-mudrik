'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CheckCircle2, Crown, GraduationCap, HeartHandshake, Medal, Star, Users } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type Catalog = {
  levels: { id: string; code: string; name: string; description: string | null; sequence: number }[];
  courses: { id: string; code?: string; title: string; description: string | null; feeType: string; price: string; minAge: number | null; maxAge: number | null }[];
};

const levelEn: Record<string, { name: string; description: string }> = {
  'LV-01': { name: 'Foundation and reading', description: 'Letters, articulation points, and correct reading.' },
  'LV-02': { name: 'Beginner recitation and memorisation', description: 'Short surahs and the basics of tajweed.' },
  'LV-03': { name: 'Structured memorisation', description: 'New memorisation and review according to an organised plan.' },
  'LV-04': { name: 'Advanced tajweed and mastery', description: 'Applied tajweed and consolidating what was memorised.' },
  'LV-05': { name: 'Ijazah and qira’at', description: 'A specialised track with dedicated admission conditions.' },
};
const courseEn: Record<string, string> = {
  'CR-101': 'Foundation circle for children',
  'CR-102': 'Correct recitation for young learners',
  'CR-201': 'Structured memorisation programme',
  'CR-202': 'Tajweed and mastery course',
};

export function LevelCatalog() {
  const { locale } = useLocale();
  const en = locale === 'en';
  const [catalog, setCatalog] = useState<Catalog>({ levels: [], courses: [] });
  const [error, setError] = useState('');
  useEffect(() => {
    api<Catalog>('/api/catalog').then(setCatalog).catch((err) => setError(err.message));
  }, []);

  return <main className="container catalog-page">
    <div className="catalog-intro"><span className="section-kicker">{en ? 'Tracks and levels' : 'المسارات والمستويات'}</span><h1>{en ? 'Choose the right starting point' : 'اختر نقطة البداية المناسبة لك'}</h1><p>{en ? 'The student may choose a preferred level. Admission then continues with an academic assessment to confirm the level and plan.' : 'يستطيع الطالب اختيار المستوى الذي يرغب فيه. ويُستكمل الالتحاق بتقييم أكاديمي للتأكد من مناسبة المستوى والخطة التعليمية.'}</p></div>
    {error && <div className="form-message">{error}</div>}
    <div className="level-grid">{catalog.levels.map((level) => <article className="level-card" key={level.id}>
      <div className="level-card-top"><span className="level-number sage">{String(level.sequence).padStart(2, '0')}</span></div>
      <h2>{en ? (levelEn[level.code]?.name || level.name) : level.name}</h2><p>{en ? (levelEn[level.code]?.description || level.description) : level.description}</p>
      <div className="level-outcome"><CheckCircle2 size={15}/><span>{en ? 'Choice is subject to assessment' : 'اختيار يخضع للتقييم'}</span></div>
      <Link href={`/admissions?level=${encodeURIComponent(level.name)}`} className="text-link">{en ? 'Choose this level' : 'اختيار هذا المستوى'} <ArrowLeft size={13}/></Link>
    </article>)}</div>
    <div className="policy-note"><BookOpen size={18}/><div><strong>{en ? 'Choosing a level is not final approval' : 'اختيار المستوى لا يعني الاعتماد النهائي'}</strong><p>{en ? 'The level is approved after assessment, and any suggested change is discussed with the student or parent before enrolment is fixed.' : 'يُعتمد المستوى بعد التقييم، ويُناقش أي تعديل مقترح مع الطالب أو ولي الأمر قبل تثبيت التسجيل.'}</p></div></div>
    <div className="catalog-intro courses-intro"><span className="section-kicker">{en ? 'Programmes and courses' : 'البرامج والكورسات'}</span><h2>{en ? 'Free and paid programmes by curriculum' : 'برامج مجانية ومدفوعة حسب المنهج'}</h2></div>
    <div className="course-grid">{catalog.courses.map((course) => <article className="course-card" key={course.id}>
      <div className="course-card-head"><span className={course.feeType === 'FREE' ? 'fee-pill free' : 'fee-pill paid'}>{course.feeType === 'FREE' ? (en ? 'Free' : 'مجاني') : (en ? 'Paid' : 'مدفوع')}</span><span className="course-age">{course.minAge && course.maxAge ? (en ? `Ages ${course.minAge} to ${course.maxAge}` : `من ${course.minAge} إلى ${course.maxAge} سنة`) : (en ? 'By assessment' : 'حسب التقييم')}</span></div>
      <h3>{en ? (courseEn[course.code || ''] || course.title) : course.title}</h3><p>{course.description}</p>
      <div className="course-meta"><span><Users size={13}/>{en ? 'Group' : 'مجموعة'}</span><strong>{course.feeType === 'FREE' ? (en ? 'Free' : 'مجاناً') : `${course.price} ${en ? 'OMR' : 'ر.ع'}`}</strong></div>
      <Link href={`/admissions?course=${encodeURIComponent(course.title)}`} className="btn btn-secondary btn-block">{en ? 'Apply' : 'طلب الالتحاق'} <ArrowLeft size={14}/></Link>
    </article>)}</div>
  </main>;
}

export function TeacherRecruitmentIntro() {
  const { locale } = useLocale();
  const en = locale === 'en';
  return <div className="teacher-recruitment-banner"><div className="recruitment-icon"><GraduationCap size={22}/></div><div><strong>{en ? 'Join the Academy Mudrik teaching staff' : 'انضم إلى هيئة التدريس في أكاديمية مدرك'}</strong><p>{en ? 'We receive teacher applications for voluntary or paid work. The cooperation model is set after review and approval.' : 'نستقبل طلبات المعلمين والمعلمات للعمل التطوعي أو بمقابل، ويُحدد نظام التعاون بعد المراجعة والاعتماد.'}</p></div><Link href="/teachers/apply" className="btn btn-primary">{en ? 'Apply to teach' : 'تقديم طلب تدريس'} <ArrowLeft size={14}/></Link></div>;
}

export function RewardPreview() {
  const { locale } = useLocale();
  const en = locale === 'en';
  return <section className="panel reward-preview"><div className="panel-head"><div><h2>{en ? 'Achievement and motivation' : 'نظام الإنجاز والتحفيز'}</h2><p>{en ? 'Rewards tied to effort, discipline, and real progress' : 'مكافآت مرتبطة بالاجتهاد والانضباط والتقدم الحقيقي'}</p></div><span className="status-pill">{en ? 'Motivation system' : 'نظام تحفيزي'}</span></div>
    <div className="reward-grid">
      <div><span className="reward-icon points"><Star size={19}/></span><strong>{en ? 'Points' : 'النقاط'}</strong><small>{en ? 'Awarded by clear criteria' : 'تُمنح وفق معايير محددة'}</small></div>
      <div><span className="reward-icon medals"><Medal size={19}/></span><strong>{en ? 'Medals and cups' : 'الأوسمة والكؤوس'}</strong><small>{en ? 'For completed achievements and stages' : 'للإنجازات والمراحل المكتملة'}</small></div>
      <div><span className="reward-icon crowns"><Crown size={19}/></span><strong>{en ? 'Crowns' : 'التيجان'}</strong><small>{en ? 'For consistency and excellence' : 'للاستمرارية والتميز'}</small></div>
      <div><span className="reward-icon team"><HeartHandshake size={19}/></span><strong>{en ? 'Appreciation certificates' : 'شهادات التقدير'}</strong><small>{en ? 'To build confidence and motivation' : 'تعزيز الثقة والتحفيز'}</small></div>
    </div>
  </section>;
}

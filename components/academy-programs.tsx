'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CheckCircle2, Crown, GraduationCap, HeartHandshake, Medal, Star, Users } from 'lucide-react';
import { api } from '@/lib/api-client';

type Catalog = {
  levels: { id: string; code: string; name: string; description: string | null; sequence: number }[];
  courses: { id: string; title: string; description: string | null; feeType: string; price: string; minAge: number | null; maxAge: number | null }[];
};

export function LevelCatalog() {
  const [catalog, setCatalog] = useState<Catalog>({ levels: [], courses: [] });
  const [error, setError] = useState('');
  useEffect(() => {
    api<Catalog>('/api/catalog').then(setCatalog).catch((err) => setError(err.message));
  }, []);

  return <main className="container catalog-page">
    <div className="catalog-intro"><span className="section-kicker">المسارات والمستويات</span><h1>اختر نقطة البداية المناسبة لك</h1><p>يستطيع الطالب اختيار المستوى الذي يرغب فيه. ويُستكمل الالتحاق بتقييم أكاديمي للتأكد من مناسبة المستوى والخطة التعليمية.</p></div>
    {error && <div className="form-message">{error}</div>}
    <div className="level-grid">{catalog.levels.map((level) => <article className="level-card" key={level.id}>
      <div className="level-card-top"><span className="level-number sage">{String(level.sequence).padStart(2, '0')}</span></div>
      <h2>{level.name}</h2><p>{level.description}</p>
      <div className="level-outcome"><CheckCircle2 size={15}/><span>اختيار يخضع للتقييم</span></div>
      <Link href={`/admissions?level=${encodeURIComponent(level.name)}`} className="text-link">اختيار هذا المستوى <ArrowLeft size={13}/></Link>
    </article>)}</div>
    <div className="policy-note"><BookOpen size={18}/><div><strong>اختيار المستوى لا يعني الاعتماد النهائي</strong><p>يُعتمد المستوى بعد التقييم، ويُناقش أي تعديل مقترح مع الطالب أو ولي الأمر قبل تثبيت التسجيل.</p></div></div>
    <div className="catalog-intro courses-intro"><span className="section-kicker">البرامج والكورسات</span><h2>برامج مجانية ومدفوعة حسب المنهج</h2></div>
    <div className="course-grid">{catalog.courses.map((course) => <article className="course-card" key={course.id}>
      <div className="course-card-head"><span className={course.feeType === 'FREE' ? 'fee-pill free' : 'fee-pill paid'}>{course.feeType === 'FREE' ? 'مجاني' : 'مدفوع'}</span><span className="course-age">{course.minAge && course.maxAge ? `من ${course.minAge} إلى ${course.maxAge} سنة` : 'حسب التقييم'}</span></div>
      <h3>{course.title}</h3><p>{course.description}</p>
      <div className="course-meta"><span><Users size={13}/>مجموعة</span><strong>{course.feeType === 'FREE' ? 'مجاناً' : `${course.price} ر.ع`}</strong></div>
      <Link href={`/admissions?course=${encodeURIComponent(course.title)}`} className="btn btn-secondary btn-block">طلب الالتحاق <ArrowLeft size={14}/></Link>
    </article>)}</div>
  </main>;
}

export function TeacherRecruitmentIntro() {
  return <div className="teacher-recruitment-banner"><div className="recruitment-icon"><GraduationCap size={22}/></div><div><strong>انضم إلى هيئة التدريس في أكاديمية مدرك</strong><p>نستقبل طلبات المعلمين والمعلمات للعمل التطوعي أو بمقابل، ويُحدد نظام التعاون بعد المراجعة والاعتماد.</p></div><Link href="/teachers/apply" className="btn btn-primary">تقديم طلب تدريس <ArrowLeft size={14}/></Link></div>;
}

export function RewardPreview() {
  return <section className="panel reward-preview"><div className="panel-head"><div><h2>نظام الإنجاز والتحفيز</h2><p>مكافآت مرتبطة بالاجتهاد والانضباط والتقدم الحقيقي</p></div><span className="status-pill">نظام تحفيزي</span></div>
    <div className="reward-grid">
      <div><span className="reward-icon points"><Star size={19}/></span><strong>النقاط</strong><small>تُمنح وفق معايير محددة</small></div>
      <div><span className="reward-icon medals"><Medal size={19}/></span><strong>الأوسمة والكؤوس</strong><small>للإنجازات والمراحل المكتملة</small></div>
      <div><span className="reward-icon crowns"><Crown size={19}/></span><strong>التيجان</strong><small>للاستمرارية والتميز</small></div>
      <div><span className="reward-icon team"><HeartHandshake size={19}/></span><strong>شهادات التقدير</strong><small>تعزيز الثقة والتحفيز</small></div>
    </div>
  </section>;
}

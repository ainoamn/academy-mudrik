import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';

const steps = [
  ['اقرأ الشروط', 'راجع شروط القبول وسياسة الحضور والورد اليومي قبل إنشاء الطلب.'],
  ['قدّم الطلب', 'أدخل بيانات الطالب وولي الأمر، وارفع تلاوة قصيرة إن أمكن لتحديد المستوى.'],
  ['انتظر المراجعة', 'يراجع فريق القبول الطلب، وقد يطلب تقييماً صوتياً أو مقابلة قصيرة.'],
  ['ادخل المنصة', 'بعد القبول تدخل بحساب BHD، ثم يتابع ولي الأمر ملف كل ابن بشكل مستقل.'],
  ['ابدأ المتابعة اليومية', 'سجّل الورد، احضر الحلقة من داخل المنصة، وقدّم العذر قبل الموعد عند الحاجة.'],
];

export default function HowToRegisterPage() {
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container">
        <div className="catalog-intro">
          <span className="section-kicker">دليل التسجيل</span>
          <h1>طريقة التسجيل في أكاديمية مدرك</h1>
          <p>خطوات واضحة من تقديم الطلب حتى متابعة الحلقة والورد اليومي.</p>
        </div>
        <div className="steps-grid">
          {steps.map(([title, text], index) => <div className="step-card" key={title}><div className="step-number">{`0${index + 1}`}</div><h3>{title}</h3><p>{text}</p></div>)}
        </div>
        <div className="hero-buttons" style={{ justifyContent: 'center', marginTop: 28 }}>
          <Link href="/terms" className="btn btn-secondary">شروط القبول</Link>
          <Link href="/admissions" className="btn btn-primary">ابدأ التسجيل</Link>
        </div>
      </div>
    </main>
  </>;
}

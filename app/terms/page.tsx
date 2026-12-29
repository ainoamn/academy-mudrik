import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';

const rules = [
  'اختيار المستوى يتم بعد التقييم، ولا يُعتمد مستوى مختلف إلا بعد موافقة ولي الأمر أو الطالب.',
  'حضور الحلقة في موعدها جزء من الانتظام، والعذر يُقدَّم قبل الموعد من داخل المنصة.',
  'الورد اليومي يُسجَّل لكل طالب بشكل مستقل، ويمكن لولي الأمر تأكيده من ملف الابن.',
  'انقطاع الورد أو تكرار الغياب يصدر إنذاراً ظاهراً، أما الاستبعاد فلا يتم إلا بعد مراجعة المشرف.',
  'دخول الفصل المباشر يتم من داخل المنصة بعد التحقق من الحساب وموافقة ولي الأمر عند الحاجة.',
  'الاعتراض على حضور أو درجة يتم من صفحة الدعم داخل الحساب مع ذكر التاريخ والمجموعة.',
];

export default function TermsPage() {
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="catalog-intro">
          <span className="section-kicker">شروط القبول</span>
          <h1>ضوابط الالتحاق والمتابعة</h1>
          <p>هذه الشروط تنظّم العلاقة بين الطالب وولي الأمر والمعلم، وتحفظ حق الأسرة في المتابعة والاعتراض.</p>
        </div>
        <section className="panel">
          {rules.map((rule, index) => <div className="list-row" key={rule}><div className="list-copy"><strong>{index + 1}. {rule}</strong></div></div>)}
        </section>
        <div className="hero-buttons" style={{ justifyContent: 'center', marginTop: 24 }}>
          <Link href="/admissions" className="btn btn-primary">الموافقة والانتقال للتسجيل</Link>
        </div>
      </div>
    </main>
  </>;
}

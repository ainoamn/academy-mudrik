import { SiteHeader } from '@/components/site-header';

const news = [
  ['افتتاح حلقات الفصل الحالي', 'بدأت حلقات التلاوة والحفظ بمواعيد مسائية تناسب طلاب المدارس، مع متابعة يومية للورد والحضور.'],
  ['تأكيد ولي الأمر للورد', 'أصبح بإمكان ولي الأمر تأكيد تمام ابنه من ملفه، حتى تبقى المتابعة مشتركة بين البيت والحلقة.'],
  ['شهادات قابلة للتحقق', 'تصدر الأكاديمية شهادات برقم تحقق عام، ويمكن لأي جهة التأكد منها دون الدخول إلى الحساب.'],
];

export default function NewsPage() {
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 860 }}>
        <div className="catalog-intro">
          <span className="section-kicker">الأخبار والأنشطة</span>
          <h1>مستجدات أكاديمية مدرك</h1>
          <p>ما يهم الأسرة عن الحلقات والمتابعة والشهادات.</p>
        </div>
        {news.map(([title, body]) => <section className="panel" key={title} style={{ marginBottom: 12 }}><div className="panel-head"><div><h2>{title}</h2><p>{body}</p></div></div></section>)}
      </div>
    </main>
  </>;
}

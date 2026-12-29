import { SiteHeader } from '@/components/site-header';

const items = [
  'نجمع بيانات الطالب وولي الأمر اللازمة للتسجيل والمتابعة والحضور والتقييم فقط.',
  'ملفات التلاوة تُحفظ بشكل خاص، ولا يطّلع عليها إلا فريق القبول أو المعلم المختص.',
  'رمز ربط الابن خاص بالأسرة، ولا يُنشر في الصفحات العامة.',
  'دخول الفصل المباشر يتم بعد التحقق من الحساب وموافقة ولي الأمر عند الحاجة.',
  'يمكن طلب تصحيح البيانات أو حذف الحساب عبر صفحة الدعم داخل المنصة أو البريد الرسمي.',
  'لا نبيع بيانات الطلاب، ولا نستخدمها لإعلانات خارج نشاط الأكاديمية.',
];

export default function PrivacyPage() {
  return <>
    <SiteHeader />
    <main className="catalog-page">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="catalog-intro">
          <span className="section-kicker">الخصوصية</span>
          <h1>سياسة حماية بيانات الأسرة</h1>
          <p>نوضح هنا ما نجمعه ولماذا، وكيف نحفظ ملفات الطلاب والقُصّر.</p>
        </div>
        <section className="panel">
          {items.map((item, index) => <div className="list-row" key={item}><div className="list-copy"><strong>{index + 1}. {item}</strong></div></div>)}
        </section>
      </div>
    </main>
  </>;
}

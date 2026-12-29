import Link from 'next/link';
import {
  ArrowLeft, BookOpen, CalendarCheck, ChartNoAxesCombined, ShieldCheck,
  Users, GraduationCap, Headphones, ClipboardCheck, FileBadge, BellRing,
  Landmark, Clock3, Sparkles, HeartHandshake, BookMarked, LibraryBig,
  CheckCircle2, Globe2, ChevronLeft
} from 'lucide-react';
import { Brand } from './brand';
import { SiteHeader } from './site-header';

const programs = [
  { icon: BookOpen, title: 'مسار التأسيس والتجويد', tag: 'للمبتدئين', text: 'تعلم القراءة الصحيحة، ومخارج الحروف، وأحكام التجويد بخطة تعليمية متدرجة.' },
  { icon: GraduationCap, title: 'مسار حفظ القرآن الكريم', tag: 'حفظ منهجي', text: 'خطة حفظ منظمة تراعي مستوى الطالب وقدرته، مع متابعة يومية ومراجعة مستمرة.' },
  { icon: BookMarked, title: 'مسار المراجعة والتثبيت', tag: 'للحفاظ', text: 'برامج مراجعة تساعد على تثبيت المحفوظ، وقياس مستوى الإتقان والاستمرارية.' },
  { icon: LibraryBig, title: 'مسار المتون والإجازات', tag: 'متقدم', text: 'برامج متخصصة في المتون والقراءات والإجازات بإشراف معلمين مؤهلين.' },
];

const features = [
  { icon: Users, title: 'إدارة متكاملة للمستخدمين', text: 'حسابات منفصلة للطلاب وأولياء الأمور والمعلمين والإدارة، بصلاحيات محددة وواضحة.' },
  { icon: CalendarCheck, title: 'حلقات وجداول منظمة', text: 'إدارة مواعيد الحلقات، والطاقة الاستيعابية، والحضور، والغياب، والحصص القادمة.' },
  { icon: ChartNoAxesCombined, title: 'متابعة الأداء والتقدم', text: 'سجل تفصيلي للحفظ والمراجعة والتقييمات، مع تقارير يسهل فهمها ومشاركتها.' },
  { icon: ShieldCheck, title: 'خصوصية وأمان', text: 'حماية بيانات الطلاب، وضبط صلاحيات الوصول، وحفظ السجلات التعليمية بصورة منظمة.' },
  { icon: BellRing, title: 'تنبيهات ذكية', text: 'تنبيهات للمواعيد والواجبات والغياب وتحديثات أداء الطالب عبر قنوات التواصل المعتمدة.' },
  { icon: FileBadge, title: 'شهادات موثقة', text: 'إصدار شهادات إتمام قابلة للتحقق عبر رمز QR ورقم تسلسلي فريد.' },
];

const steps = [
  ['التسجيل الإلكتروني', 'إنشاء حساب وتقديم طلب الالتحاق بالبرنامج المناسب.'],
  ['تحديد المستوى', 'تقييم أولي للحفظ والتلاوة لتحديد المسار الملائم.'],
  ['الالتحاق بالحلقات', 'تسكين الطالب في مجموعة تتناسب مع المستوى والوقت.'],
  ['المتابعة والإنجاز', 'حضور الدروس، والتسميع، والمراجعة، وقياس التقدم.'],
];

export function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" /> منصة تعليمية عُمانية للقرآن الكريم وعلومه</span>
              <h1>رحلة القرآن،<br /><em>بمنهجية عصرية</em><br />وجذور عُمانية.</h1>
              <p className="lead">منصة تعليمية تجمع أصالة تعليم القرآن الكريم مع سهولة التقنية الحديثة؛ لتنظيم الحلقات، ومتابعة الحفظ والمراجعة، وربط الطالب بمعلمه وولي أمره في بيئة تعليمية موثوقة.</p>
              <div className="hero-buttons">
                <Link href="/levels" className="btn btn-secondary">استكشف المستويات</Link>
                <Link href="/admissions" className="btn btn-primary">ابدأ رحلتك التعليمية <ArrowLeft size={15} /></Link>
                <Link href="/login" className="btn btn-secondary">الدخول إلى المنصة</Link>
              </div>
              <div className="hero-note">
                <span><CheckCircle2 size={14} /> بيئة تعليمية منظمة</span>
                <span><ShieldCheck size={14} /> حسابات وصلاحيات آمنة</span>
                <span><Globe2 size={14} /> من سلطنة عُمان</span>
              </div>
            </div>
            <div className="hero-art" aria-label="هوية أكاديمية مدرك">
              <div className="arch-card">
                <div className="arch-inner">
                  <div className="arch-seal"><span>م</span></div>
                  <strong>أكاديمية مدرك</strong>
                  <small>للقرآن الكريم وعلومه</small>
                </div>
              </div>
              <div className="floating-note one">
                <span className="float-icon"><BookOpen size={18} /></span>
                <span><b>تعلم بخطة واضحة</b><small>حفظ · مراجعة · تقييم</small></span>
              </div>
              <div className="floating-note two">
                <span className="float-icon"><HeartHandshake size={18} /></span>
                <span><b>أسرة تعليمية واحدة</b><small>طالب · ولي أمر · معلم</small></span>
              </div>
            </div>
          </div>
        </section>

        <div className="container">
          <div className="trust-row">
            <div className="trust-item"><span className="iconbox"><BookOpen size={19} /></span><span><strong>مسارات قرآنية</strong><small>مراحل تناسب مختلف المستويات</small></span></div>
            <div className="trust-item"><span className="iconbox"><Users size={19} /></span><span><strong>متابعة مترابطة</strong><small>الطالب وولي الأمر والمعلم</small></span></div>
            <div className="trust-item"><span className="iconbox"><ClipboardCheck size={19} /></span><span><strong>تقييم مستمر</strong><small>سجل للحفظ والمراجعة والأداء</small></span></div>
            <div className="trust-item"><span className="iconbox"><ShieldCheck size={19} /></span><span><strong>حوكمة وخصوصية</strong><small>صلاحيات واضحة وبيانات محمية</small></span></div>
          </div>
        </div>

        <section className="section section-white" id="about">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">هويتنا ورؤيتنا</span>
              <h2>تعليم قرآني أصيل، بإدارة تواكب المستقبل</h2>
              <p>تسعى أكاديمية مدرك إلى توفير بيئة تعليمية متكاملة تعين الطالب على الارتباط بكتاب الله، وتمنح الأسرة والمعلم والإدارة أدوات واضحة لمتابعة العملية التعليمية.</p>
            </div>
            <div className="cards-grid">
              <article className="feature-card"><div className="card-icon"><Landmark size={22} /></div><h3>جذور عُمانية</h3><p>هوية بصرية مستلهمة من العمارة العُمانية وقيم المجتمع، بتقديم عصري يليق بمنصة تعليمية وطنية.</p></article>
              <article className="feature-card"><div className="card-icon"><HeartHandshake size={22} /></div><h3>عناية بالمتعلم</h3><p>مسارات تراعي الفروق الفردية، ومتابعة تربط بين الطالب والمعلم وولي الأمر.</p></article>
              <article className="feature-card"><div className="card-icon"><Sparkles size={22} /></div><h3>تطوير مستمر</h3><p>تقنيات تنظيمية وتحليلية تساعد على رفع جودة التعليم وتخفيف الأعمال الإدارية المتكررة.</p></article>
            </div>
          </div>
        </section>

        <section className="section" id="programs">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">البرامج التعليمية</span>
              <h2>مسارات تتدرج مع رحلة الطالب</h2>
              <p>تُبنى البرامج على مستوى الطالب وهدفه التعليمي، مع إمكانية تخصيص الخطط والمراحل من لوحة الإدارة.</p>
            </div>
            <div className="cards-grid">
              {programs.map((p) => {
                const Icon = p.icon;
                return <article className="program-card" key={p.title}><span className="program-tag">{p.tag}</span><div className="card-icon"><Icon size={22} /></div><h3>{p.title}</h3><p>{p.text}</p><Link href="/levels" className="arrow-link">تفاصيل المستوى <ChevronLeft size={14} /></Link></article>;
              })}
            </div>
          </div>
        </section>

        <section className="section section-white" id="features">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">منصة واحدة، منظومة مترابطة</span>
              <h2>كل ما تحتاجه العملية التعليمية في مكان واحد</h2>
              <p>نظام موحد لتقليل الأعمال اليدوية، وتوحيد بيانات الطلاب، وتحسين التواصل بين جميع أطراف الأكاديمية.</p>
            </div>
            <div className="cards-grid">
              {features.map((f) => { const Icon = f.icon; return <article className="feature-card" key={f.title}><div className="card-icon"><Icon size={22} /></div><h3>{f.title}</h3><p>{f.text}</p></article>; })}
            </div>
          </div>
        </section>

        <section className="section" id="journey">
          <div className="container">
            <div className="section-head">
              <span className="section-kicker">رحلتك التعليمية</span>
              <h2>من التسجيل إلى إتقان التلاوة والحفظ</h2>
              <p>خطوات واضحة تجعل رحلة الطالب مفهومة منذ تقديم الطلب وحتى إتمام البرنامج.</p>
            </div>
            <div className="steps-grid">
              {steps.map(([title, text], i) => <div className="step-card" key={title}><div className="step-number">{`0${i + 1}`}</div><h3>{title}</h3><p>{text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="section section-white" id="contact">
          <div className="container">
            <div className="cta-band">
              <div><h2>ابدأ رحلة تعليمية أكثر تنظيماً</h2><p>أنشئ حسابك، وقدّم طلب الالتحاق، وتابع خطواتك عبر منصة أكاديمية مدرك.</p></div>
              <Link className="btn" href="/teachers/apply">الانضمام كمعلم</Link>
              <Link className="btn" href="/admissions">التسجيل في الأكاديمية <ArrowLeft size={15} /></Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div><Brand light /><p className="footer-about">منصة تعليمية عُمانية للقرآن الكريم وعلومه، تجمع بين أصالة التعليم وجودة التنظيم وسهولة التقنية.</p></div>
            <div className="footer-col"><h4>الأكاديمية</h4><a href="/#about">عن الأكاديمية</a><a href="/#programs">البرامج التعليمية</a><a href="/teachers">هيئة التدريس</a><Link href="/news">الأخبار</Link></div>
            <div className="footer-col"><h4>بوابات المنصة</h4><Link href="/login">تسجيل الدخول</Link><Link href="/levels">المستويات</Link><Link href="/teachers/apply">انضم كمعلم</Link><Link href="/parent">بوابة ولي الأمر</Link><Link href="/student/my-groups">بوابة الطالب</Link></div>
            <div className="footer-col"><h4>المساعدة</h4><Link href="/how-to-register">طريقة التسجيل</Link><Link href="/admissions/status">متابعة الطلب</Link><Link href="/faq">الأسئلة الشائعة</Link><Link href="/terms">شروط القبول</Link><Link href="/privacy">الخصوصية</Link><a href="mailto:info@academy-mudrik.om">تواصل معنا</a></div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} أكاديمية مدرك. جميع الحقوق محفوظة.</span><span>سلطنة عُمان · صُممت بهوية عُمانية معاصرة</span></div>
        </div>
      </footer>
    </>
  );
}

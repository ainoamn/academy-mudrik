import type { Locale } from './i18n/locale';

type Knowledge = { keys: string[]; ar: string; en: string };

const knowledge: Knowledge[] = [
  {
    keys: ['تسجيل', 'أسجل', 'اسجل', 'التحاق', 'register', 'admission', 'apply'],
    ar: 'للتسجيل: اقرأ شروط القبول، ثم قدّم طلب الالتحاق مع بيانات الطالب وولي الأمر وتلاوة قصيرة إن أمكن. بعد المراجعة تدخل المنصة بحساب BHD. يمكنك متابعة حالة الطلب من صفحة متابعة الطلب برقم الطلب وهاتف ولي الأمر.',
    en: 'To register: read the admission terms, then submit the application with student and parent details and a short recitation if possible. After review you enter with a BHD account. You can track the request from Application status using the request number and parent phone.',
  },
  {
    keys: ['ورد', 'wird', 'يومي'],
    ar: 'الورد اليومي يُسجَّل في يومه من بوابة الطالب أو ولي الأمر. ولي الأمر يستطيع تأكيد التمام من ملف الابن. انقطاع يومين يصدر إنذاراً أول، وأربعة أيام إنذاراً أخيراً، وستة أيام توصية استبعاد بانتظار مراجعة بشرية.',
    en: 'Daily wird is recorded on the same day from the student or parent portal. The parent can confirm completion from the child file. Missing two days issues a first warning, four days a final warning, and six days an exclusion recommendation pending human review.',
  },
  {
    keys: ['حلقة', 'فصل', 'live', 'classroom', 'circle'],
    ar: 'دخول الحلقة يتم من جدول الحلقات داخل المنصة بعد التحقق من الحساب. الفصل المباشر يعمل عبر LiveKit عند ضبط المفاتيح. دخول القاصر يحتاج موافقة ولي الأمر عند تفعيل هذا الشرط.',
    en: 'Join the circle from the in-platform schedule after the account is verified. The live classroom uses LiveKit once keys are configured. A minor needs parent consent when that rule is enabled.',
  },
  {
    keys: ['واجب', 'homework'],
    ar: 'المعلم يسند الواجب، والطالب أو ولي الأمر يسلّمه، ثم يراجعه المعلم. تظهر الواجبات في مجموعاتي وفي بوابة ولي الأمر.',
    en: 'The teacher assigns homework, the student or parent submits it, and the teacher reviews it. Homework appears in My groups and in the parent portal.',
  },
  {
    keys: ['شهادة', 'certificate', 'verify', 'تحقق'],
    ar: 'الشهادات تظهر في إنجازات الطالب وملف ولي الأمر. التحقق العام يتم عبر /verify ثم رمز الشهادة، مثل /verify/AZVERIFY1.',
    en: 'Certificates appear in student achievements and the parent child file. Public verification is at /verify followed by the code, for example /verify/AZVERIFY1.',
  },
  {
    keys: ['غياب', 'عذر', 'excuse', 'absence', 'إنذار', 'warning'],
    ar: 'قدّم العذر قبل موعد الحلقة من صفحة الأعذار. العذر المقبول يمنع احتساب الغياب. الإنذار يظهر فوراً، أما الاستبعاد فلا يتم إلا بعد مراجعة المشرف. يمكن الاعتراض من صفحة الدعم.',
    en: 'Submit an excuse before the circle from the excuses page. An accepted excuse prevents the absence from counting. A warning appears immediately, while exclusion happens only after supervisor review. Objections go through Support.',
  },
  {
    keys: ['ولي', 'ابن', 'ربط', 'pin', 'parent', 'child'],
    ar: 'حساب ولي الأمر الواحد يتابع جميع الأبناء. لربط ابن مسجّل مسبقاً أدخل رقم الطالب ورمز الربط من صفحة أبنائي. لكل ابن ورد وحضور وتقارير مستقلة.',
    en: 'One parent account follows every child. To link an existing student, enter the student number and link PIN from My children. Each child has a separate wird, attendance, and report record.',
  },
  {
    keys: ['دفع', 'رسوم', 'فاتورة', 'payment', 'fee', 'thawani'],
    ar: 'الرسوم تظهر قبل تأكيد الطلب. حتى تفعيل حساب تاجر عُماني تبقى الفاتورة معلّقة ويؤكدها فريق المالية. عند ضبط ثواني يُفتح الدفع المستضاف ولا تُحفظ بيانات البطاقة لدى الأكاديمية.',
    en: 'Fees are shown before confirming a request. Until an Omani merchant account is enabled, the invoice stays pending and finance confirms it. When Thawani is configured, hosted checkout opens and the academy never stores card data.',
  },
  {
    keys: ['دخول', 'bhd', 'login', 'حساب'],
    ar: 'الدخول الأساسي عبر حساب BHD الموحّد. النموذج المحلي للطوارئ فقط. بعد الدخول تُفتح بوابة الدور: طالب أو ولي أمر أو معلم أو إدارة.',
    en: 'Primary sign-in is the unified BHD account. The local form is for emergency use. After sign-in you enter the portal for your role: student, parent, teacher, or administration.',
  },
  {
    keys: ['مستوى', 'تسكين', 'level', 'placement'],
    ar: 'يمكن اختيار المستوى عند التسجيل، ثم يُقيَّم الطالب. لا يُعتمد مستوى مختلف إلا بعد موافقة الطالب أو ولي الأمر. الإدارة تقترح التسكين حسب المستوى والسعة.',
    en: 'A level can be chosen at registration, then the student is assessed. A different level is approved only after student or parent confirmation. Administration suggests placement by level and remaining capacity.',
  },
];

export function answerFromKnowledge(question: string, locale: Locale) {
  const text = question.trim().toLowerCase();
  if (!text) {
    return locale === 'en'
      ? 'Please write a question about registration, wird, circles, homework, or certificates.'
      : 'اكتب سؤالاً عن التسجيل أو الورد أو الحلقات أو الواجبات أو الشهادات.';
  }
  const hit = knowledge.find((item) => item.keys.some((key) => text.includes(key)));
  if (hit) return locale === 'en' ? hit.en : hit.ar;
  return locale === 'en'
    ? 'I can help with registration, daily wird, circles, homework, certificates, excuses, parent linking, fees, and sign-in. Ask about one of these, or open Support from your portal.'
    : 'أستطيع المساعدة في التسجيل، والورد اليومي، والحلقات، والواجبات، والشهادات، والأعذار، وربط الأبناء، والرسوم، وتسجيل الدخول. اسأل عن أحد هذه المواضيع، أو افتح الدعم من بوابتك.';
}

export async function answerWithModel(question: string, locale: Locale) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return { source: 'local' as const, answer: answerFromKnowledge(question, locale) };
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const response = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: locale === 'en'
            ? 'You are the Madrak Academy assistant. Answer briefly about this Omani Quran academy. Do not invent student grades, payments, or private records. If unsure, direct the user to Support.'
            : 'أنت مساعد أكاديمية مدرك. أجب باختصار عن هذه الأكاديمية العُمانية للقرآن. لا تختلق درجات أو مدفوعات أو سجلات خاصة. إذا لم تكن متأكداً فوجّه المستخدم إلى الدعم.',
        },
        { role: 'user', content: question },
      ],
    }),
  });
  if (!response.ok) return { source: 'local' as const, answer: answerFromKnowledge(question, locale) };
  const data = await response.json() as { choices?: { message?: { content?: string } }[] };
  const answer = data.choices?.[0]?.message?.content?.trim();
  return answer ? { source: 'model' as const, answer } : { source: 'local' as const, answer: answerFromKnowledge(question, locale) };
}

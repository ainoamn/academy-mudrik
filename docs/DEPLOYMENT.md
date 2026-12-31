# النشر

الموقع المنشور:
- https://m.bhd-om.com
- https://academy-mudrik.vercel.app
- https://academy-mudrik-one.vercel.app
- https://academy-z-one.vercel.app

لوحة الإدارة: https://m.bhd-om.com/ADMIN

المستودع: https://github.com/ainoamn/academy-mudrik

## التطوير

1. انسخ `.env.example` إلى `.env`.
2. ضع رابط PostgreSQL في `DATABASE_URL` والرابط المباشر في `DIRECT_URL`.
3. نفّذ `npx prisma migrate deploy` ثم `npx prisma db seed`.
4. شغّل `npm run dev`.

## Vercel

1. اربط المستودع بمشروع Vercel.
2. أضف المتغيرات: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET`.
3. أمر البناء: `prisma generate && next build`.
4. بعد كل نشر يتضمّن ترحيلاً جديداً نفّذ على قاعدة الإنتاج: `npx prisma migrate deploy`.
   الترحيلات الحالية تشمل `20261230090000_admin_console` و`20261230141000_live_pulse`.
5. لا تضع أسراراً في متغيرات `NEXT_PUBLIC_`.

## النسخ الاحتياطي

استخدم أدوات مزود PostgreSQL لإنشاء نسخة احتياطية دورية، واختبر الاستعادة على بيئة منفصلة قبل الاعتماد عليها.

## ما يبقى معلقاً على مفاتيح خارجية

- فتح غرف LiveKit الفعلية
- تحصيل ثواني أو أمول باي
- إرسال واتساب والبريد
- التخزين السحابي الخارجي إذا رغبت الأكاديمية بنقله خارج قاعدة البيانات

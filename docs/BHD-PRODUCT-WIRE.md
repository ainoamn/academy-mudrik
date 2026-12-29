# ربط أكاديمية مدرك بهوية BHD الحية

> **المنتج:** `bhd-academy-z` · https://academy-z-one.vercel.app  
> **الهوية:** https://id.bhd-om.com  
> **المصدر:** سياسات [ainoamn/ONE-BHD](https://github.com/ainoamn/ONE-BHD)

## مطبَّق

| البند | المسار |
|---|---|
| سكربت الهوية والمشغّل | `app/layout.tsx` |
| عزل الحساب / Silent SSO | `components/bhd/*` |
| OAuth start / callback / logout / rebind | `app/api/auth/bhd/*` |
| دخول الإدارة | `app/api/auth/admin-entry` |
| ربط الحساب المحلي | عمود `User.bhdSub` |
| جلسة المنتج | `az_session` لمدة 40 يوماً بلا مهلة خمول |

## هوية العميل

- `client_id`: `bhd-academy-z`
- `origin`: `https://academy-z-one.vercel.app`
- `redirect_uri`: `https://academy-z-one.vercel.app/api/auth/bhd/callback`
- Issuer: `https://id.bhd-om.com`

الأدوار تبقى داخل قاعدة الأكاديمية بعد التعرف على `sub`. الهوية لا تمنح صلاحية مدير.

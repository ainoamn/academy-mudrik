import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/brand';
import { getSessionUser } from '@/lib/auth';
import { dashboardPath, isStaff } from '@/lib/permissions';
import { getRequestLocale } from '@/lib/i18n/server';

export default async function NoAdminPage() {
  const user = await getSessionUser();
  if (!user) redirect('/api/auth/admin-entry?next=/ADMIN');
  if (isStaff(user.role)) redirect('/ADMIN');
  const locale = await getRequestLocale();
  const en = locale === 'en';
  return (
    <main className="auth-main" style={{ minHeight: '100vh' }}>
      <section className="auth-card">
        <Brand />
        <h2>{en ? 'This account cannot open administration' : 'هذا الحساب لا يملك صلاحية الإدارة'}</h2>
        <p>
          {en
            ? 'You are signed in, but this account is not an academy admin, supervisor, or finance user. Sign in with an administration account to open /ADMIN.'
            : 'تم تسجيل الدخول، لكن هذا الحساب ليس حساب إدارة أو إشراف أو مالية. ادخل بحساب إداري لفتح لوحة /ADMIN.'}
        </p>
        <Link className="btn btn-primary btn-block" href="/api/auth/admin-entry?next=/ADMIN">
          {en ? 'Sign in as administration' : 'الدخول بحساب الإدارة'}
        </Link>
        <p className="form-foot">
          <Link href={dashboardPath(user.role)} className="text-link">{en ? 'Go to my portal' : 'الانتقال إلى بوابتي'}</Link>
          {' · '}
          <Link href="/" className="text-link">{en ? 'Home' : 'الرئيسية'}</Link>
        </p>
      </section>
    </main>
  );
}

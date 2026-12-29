'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Brand } from '@/components/brand';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useLocale } from '@/components/locale-provider';
import { api } from '@/lib/api-client';

export function RegisterForm() {
  const { t } = useLocale();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'PARENT' | 'STUDENT'>('PARENT');
  const [error, setError] = useState('');
  const router = useRouter();

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const result = await api<{ redirectTo: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, phone, email, password, role }),
      });
      router.push(result.redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('registerFail'));
    }
  }

  return <div className="auth-page"><main className="auth-main" style={{ margin: '40px auto', maxWidth: 520 }}>
    <form className="auth-card" onSubmit={submit}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Brand /><LanguageSwitcher /></div>
      <h2>{t('registerTitle')}</h2>
      <label className="form-field"><span>{t('fullName')}</span><input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
      <label className="form-field"><span>{t('phone')}</span><input value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      <label className="form-field"><span>{t('email')}</span><input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="form-field"><span>{t('password')}</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <label className="form-field"><span>{t('accountType')}</span><select value={role} onChange={(e) => setRole(e.target.value as 'PARENT' | 'STUDENT')}><option value="PARENT">{t('parent')}</option><option value="STUDENT">{t('student')}</option></select></label>
      {error && <div className="form-message">{error}</div>}
      <button className="btn btn-primary btn-block" type="submit">{t('createAccount')}</button>
      <p className="form-foot"><Link href="/login" className="text-link">{t('haveAccount')}</Link></p>
    </form>
  </main></div>;
}

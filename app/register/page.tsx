'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Brand } from '@/components/brand';
import { api } from '@/lib/api-client';

export default function RegisterPage() {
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
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب.');
    }
  }

  return <div className="auth-page"><main className="auth-main" style={{ margin: '40px auto', maxWidth: 520 }}>
    <form className="auth-card" onSubmit={submit}>
      <Brand />
      <h2>إنشاء حساب</h2>
      <label className="form-field"><span>الاسم الكامل</span><input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
      <label className="form-field"><span>رقم الهاتف</span><input value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      <label className="form-field"><span>البريد الإلكتروني</span><input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="form-field"><span>كلمة المرور</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <label className="form-field"><span>نوع الحساب</span><select value={role} onChange={(e) => setRole(e.target.value as 'PARENT' | 'STUDENT')}><option value="PARENT">ولي أمر</option><option value="STUDENT">طالب</option></select></label>
      {error && <div className="form-message">{error}</div>}
      <button className="btn btn-primary btn-block" type="submit">إنشاء الحساب</button>
      <p className="form-foot"><Link href="/login" className="text-link">لديك حساب؟ سجّل الدخول</Link></p>
    </form>
  </main></div>;
}

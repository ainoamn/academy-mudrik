'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { api } from '@/lib/api-client';

export function LoginForm() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError('يرجى إدخال رقم الهاتف وكلمة المرور.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await api<{ redirectTo: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      router.push(params.get('next') || result.redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setLoading(false);
    }
  };

  return <div className="auth-page">
    <aside className="auth-aside">
      <Brand light />
      <div className="auth-aside-copy"><span className="eyebrow" style={{background:'rgba(255,255,255,.08)',borderColor:'rgba(255,255,255,.16)',color:'#e5d7b7'}}>بوابتك إلى المعرفة</span><h1>مرحباً بك في<br />أكاديمية مدرك.</h1><p>مساحتك التعليمية لمتابعة الحلقات، وتنظيم التعلم، والتواصل مع الأسرة التعليمية في منصة واحدة.</p></div>
      <div className="auth-aside-foot">سلطنة عُمان · القرآن الكريم وعلومه</div>
    </aside>
    <main className="auth-main">
      <form className="auth-card" onSubmit={submit}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:22}}><Brand /><Link href="/" className="text-link">الرئيسية</Link></div>
        <h2>تسجيل الدخول</h2><p>الدخول الأساسي يتم عبر حساب BHD الموحّد. هذا النموذج للطوارئ المحلية فقط.</p>
        <a className="btn btn-primary btn-block" href="/api/auth/bhd/start">الدخول بحساب BHD</a>
        <label className="form-field"><span>رقم الهاتف أو البريد الإلكتروني</span><input value={identifier} onChange={(e)=>setIdentifier(e.target.value)} placeholder="أدخل رقم الهاتف أو البريد" autoComplete="username" /></label>
        <label className="form-field"><span>كلمة المرور</span><input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="أدخل كلمة المرور" autoComplete="current-password" /></label>
        {error && <div className="form-message" style={{background:'#fbefed',color:'#943e3e'}}>{error}</div>}
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>{loading ? 'جارٍ التحقق...' : 'الدخول إلى المنصة'} <ArrowLeft size={15}/></button>
        <p className="form-foot"><ShieldCheck size={12} style={{display:'inline',verticalAlign:'middle'}}/> الدخول مرتبط بحسابات حقيقية وصلاحيات محفوظة في الخادم.<br/>ليس لديك حساب؟ <Link href="/register" className="text-link">إنشاء حساب</Link> · <Link href="/admissions" className="text-link">قدّم طلب التحاق</Link></p>
      </form>
    </main>
  </div>;
}

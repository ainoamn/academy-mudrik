'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { useLocale } from './locale-provider';
import { api } from '@/lib/api-client';

export function LoginForm() {
  const { t } = useLocale();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError(t('loginNeed'));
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
      setError(err instanceof Error ? err.message : t('loginFail'));
    } finally {
      setLoading(false);
    }
  };

  return <div className="auth-page">
    <aside className="auth-aside">
      <Brand light />
      <div className="auth-aside-copy"><span className="eyebrow" style={{background:'rgba(255,255,255,.08)',borderColor:'rgba(255,255,255,.16)',color:'#e5d7b7'}}>{t('loginEyebrow')}</span><h1>{t('loginWelcome')}<br />{t('academy')}.</h1><p>{t('loginLead')}</p></div>
      <div className="auth-aside-foot">{t('loginFoot')}</div>
    </aside>
    <main className="auth-main">
      <form className="auth-card" onSubmit={submit}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:22,gap:10}}><Brand /><div style={{display:'flex',gap:8,alignItems:'center'}}><LanguageSwitcher /><Link href="/" className="text-link">{t('home')}</Link></div></div>
        <h2>{t('loginTitle')}</h2><p>{t('loginHint')}</p>
        <a className="btn btn-primary btn-block" href="/api/auth/bhd/start">{t('loginBhd')}</a>
        <label className="form-field"><span>{t('identifier')}</span><input value={identifier} onChange={(e)=>setIdentifier(e.target.value)} placeholder={t('identifierPh')} autoComplete="username" /></label>
        <label className="form-field"><span>{t('password')}</span><input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder={t('passwordPh')} autoComplete="current-password" /></label>
        {error && <div className="form-message" style={{background:'#fbefed',color:'#943e3e'}}>{error}</div>}
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>{loading ? t('verifying') : t('enterPlatform')} <ArrowLeft size={15}/></button>
        <p className="form-foot"><ShieldCheck size={12} style={{display:'inline',verticalAlign:'middle'}}/> {t('loginSecure')}<br/>{t('noAccount')} <Link href="/register" className="text-link">{t('createAccount')}</Link> · <Link href="/admissions" className="text-link">{t('applyAdmission')}</Link></p>
      </form>
    </main>
  </div>;
}

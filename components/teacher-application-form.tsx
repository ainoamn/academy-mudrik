'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { useLocale } from './locale-provider';

export function TeacherApplicationForm() {
  const { locale, pick } = useLocale();
  const [submitted, setSubmitted] = useState(false);
  const [applicationNumber, setApplicationNumber] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [preference, setPreference] = useState('OPEN_TO_DISCUSSION');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [qualification, setQualification] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [experience, setExperience] = useState('');
  const [notes, setNotes] = useState('');
  const [cv, setCv] = useState<File | null>(null);
  const [error, setError] = useState('');
  const governorates = locale === 'en'
    ? ['Muscat', 'Dhofar', 'Musandam', 'Al Buraimi', 'Ad Dakhiliyah', 'North Al Batinah', 'South Al Batinah', 'North Ash Sharqiyah', 'South Ash Sharqiyah', 'Ad Dhahirah', 'Al Wusta']
    : ['مسقط','ظفار','مسندم','البريمي','الداخلية','شمال الباطنة','جنوب الباطنة','شمال الشرقية','جنوب الشرقية','الظاهرة','الوسطى'];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !phone.trim() || !qualification.trim() || !specialty.trim()) {
      setError(pick('يرجى تعبئة الاسم ورقم الهاتف والمؤهل والتخصص.', 'Please fill in the name, phone, qualification, and specialty.'));
      return;
    }
    setError('');
    const form = new FormData();
    form.set('fullName', name);
    form.set('phone', phone);
    form.set('email', email);
    form.set('governorate', governorate);
    form.set('qualifications', qualification);
    form.set('specialty', specialty);
    form.set('experienceYears', experience);
    form.set('biography', notes);
    form.set('teachingPreference', preference);
    if (cv) form.set('cv', cv);
    const response = await fetch('/api/teachers/applications', { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok) {
      setError(result.message || pick('تعذر إرسال الطلب.', 'Could not send the request.'));
      return;
    }
    setApplicationNumber(result.applicationNumber);
    setTempPassword(result.temporaryPassword || '');
    setSubmitted(true);
  }

  if (submitted) return <div className="form-success-page"><div className="panel form-success-card"><CheckCircle2 size={44} color="#39836d"/><h1>{pick('تم استلام طلبك', 'Your request was received')}</h1><p>{pick('شكراً ', 'Thank you ')}{name}. {pick('رقم الطلب: ', 'Request number: ')}{applicationNumber}. {pick('لن يُفعّل التدريس قبل الاعتماد.', 'Teaching is not enabled before approval.')}</p>{tempPassword && <p>{pick('كلمة المرور المؤقتة لحسابك: ', 'Your temporary password: ')}<strong>{tempPassword}</strong></p>}<div className="application-summary"><strong>{pick('نظام التعاون المفضل', 'Preferred cooperation')}</strong><span>{preference === 'VOLUNTEER' ? pick('تطوعي', 'Volunteer') : preference === 'PAID' ? pick('بمقابل مادي', 'Paid') : pick('يُحدد لاحقاً بعد المراجعة', 'Set later after review')}</span></div><Link href="/" className="btn btn-primary">{pick('العودة إلى الموقع', 'Back to the site')}</Link></div></div>;

  return <div className="application-page"><div className="container application-container">
    <div className="application-header"><Brand/><div style={{display:'flex',gap:8,alignItems:'center'}}><LanguageSwitcher /><Link href="/" className="text-link">{pick('العودة إلى الموقع', 'Back to the site')}</Link></div></div>
    <section className="panel application-panel">
      <span className="section-kicker">{pick('بوابة استقطاب المعلمين', 'Teacher recruitment')}</span><h1>{pick('طلب الانضمام إلى هيئة التدريس', 'Application to join the teaching staff')}</h1><p className="application-lead">{pick('تستقبل الأكاديمية طلبات المعلمين والمعلمات، ويخضع جميع المتقدمين للمراجعة والتقييم من المختصين قبل اعتمادهم.', 'The academy receives teacher applications. Every applicant is reviewed by specialists before approval.')}</p>
      <form onSubmit={submit}>
        <div className="section-list">
          <label className="form-field"><span>{pick('الاسم الكامل *', 'Full name *')}</span><input value={name} onChange={(e)=>setName(e.target.value)} /></label>
          <label className="form-field"><span>{pick('رقم الهاتف *', 'Phone number *')}</span><input value={phone} onChange={(e)=>setPhone(e.target.value)} /></label>
          <label className="form-field"><span>{pick('البريد الإلكتروني', 'Email')}</span><input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} /></label>
          <label className="form-field"><span>{pick('المحافظة', 'Governorate')}</span><select value={governorate} onChange={(e)=>setGovernorate(e.target.value)}><option value="">{pick('اختر المحافظة', 'Choose a governorate')}</option>{governorates.map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="form-field"><span>{pick('المؤهل العلمي أو الشرعي *', 'Academic or Islamic qualification *')}</span><input value={qualification} onChange={(e)=>setQualification(e.target.value)} /></label>
          <label className="form-field"><span>{pick('التخصص أو مجال التدريس *', 'Specialty or teaching field *')}</span><input value={specialty} onChange={(e)=>setSpecialty(e.target.value)} /></label>
          <label className="form-field"><span>{pick('سنوات الخبرة', 'Years of experience')}</span><input type="number" min="0" value={experience} onChange={(e)=>setExperience(e.target.value)} /></label>
          <label className="form-field"><span>{pick('المرفقات', 'Attachments')}</span><div className="upload-placeholder"><FileCheck2 size={18}/><input type="file" onChange={(e)=>setCv(e.target.files?.[0] || null)} /><small>{pick('السيرة الذاتية والشهادات بحد أقصى 5 ميغابايت.', 'CV and certificates, up to 5 MB.')}</small></div></label>
        </div>
        <div className="preference-options">
          <label className={preference==='VOLUNTEER'?'preference-option selected':'preference-option'}><input type="radio" name="preference" value="VOLUNTEER" checked={preference==='VOLUNTEER'} onChange={(e)=>setPreference(e.target.value)}/><span><strong>{pick('التطوع', 'Volunteer')}</strong></span></label>
          <label className={preference==='PAID'?'preference-option selected':'preference-option'}><input type="radio" name="preference" value="PAID" checked={preference==='PAID'} onChange={(e)=>setPreference(e.target.value)}/><span><strong>{pick('بمقابل مادي', 'Paid')}</strong></span></label>
          <label className={preference==='OPEN_TO_DISCUSSION'?'preference-option selected':'preference-option'}><input type="radio" name="preference" value="OPEN_TO_DISCUSSION" checked={preference==='OPEN_TO_DISCUSSION'} onChange={(e)=>setPreference(e.target.value)}/><span><strong>{pick('يُحدد لاحقاً', 'Set later')}</strong></span></label>
        </div>
        <label className="form-field"><span>{pick('نبذة إضافية', 'Additional notes')}</span><textarea rows={4} value={notes} onChange={(e)=>setNotes(e.target.value)} /></label>
        {error && <div className="form-message">{error}</div>}
        <div className="application-policy"><ShieldCheck size={17}/><p>{pick('إرسال الطلب لا يعني القبول أو السماح بالتدريس.', 'Sending the request does not mean acceptance or permission to teach.')}</p></div>
        <button className="btn btn-primary" type="submit">{pick('إرسال طلب الانضمام', 'Send application')} <ArrowRight size={14}/></button>
      </form>
    </section>
  </div></div>;
}

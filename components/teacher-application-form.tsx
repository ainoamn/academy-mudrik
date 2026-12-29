'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';

export function TeacherApplicationForm() {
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !phone.trim() || !qualification.trim() || !specialty.trim()) {
      setError('يرجى تعبئة الاسم ورقم الهاتف والمؤهل والتخصص.');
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
      setError(result.message || 'تعذر إرسال الطلب.');
      return;
    }
    setApplicationNumber(result.applicationNumber);
    setTempPassword(result.temporaryPassword || '');
    setSubmitted(true);
  }

  if (submitted) return <div className="form-success-page"><div className="panel form-success-card"><CheckCircle2 size={44} color="#39836d"/><h1>تم استلام طلبك</h1><p>شكراً {name}. رقم الطلب: {applicationNumber}. لن يُفعّل التدريس قبل الاعتماد.</p>{tempPassword && <p>كلمة المرور المؤقتة لحسابك: <strong>{tempPassword}</strong></p>}<div className="application-summary"><strong>نظام التعاون المفضل</strong><span>{preference === 'VOLUNTEER' ? 'تطوعي' : preference === 'PAID' ? 'بمقابل مادي' : 'يُحدد لاحقاً بعد المراجعة'}</span></div><Link href="/" className="btn btn-primary">العودة إلى الموقع</Link></div></div>;

  return <div className="application-page"><div className="container application-container">
    <div className="application-header"><Brand/><Link href="/" className="text-link">العودة إلى الموقع</Link></div>
    <section className="panel application-panel">
      <span className="section-kicker">بوابة استقطاب المعلمين</span><h1>طلب الانضمام إلى هيئة التدريس</h1><p className="application-lead">تستقبل الأكاديمية طلبات المعلمين والمعلمات، ويخضع جميع المتقدمين للمراجعة والتقييم من المختصين قبل اعتمادهم.</p>
      <form onSubmit={submit}>
        <div className="section-list">
          <label className="form-field"><span>الاسم الكامل *</span><input value={name} onChange={(e)=>setName(e.target.value)} /></label>
          <label className="form-field"><span>رقم الهاتف *</span><input value={phone} onChange={(e)=>setPhone(e.target.value)} /></label>
          <label className="form-field"><span>البريد الإلكتروني</span><input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} /></label>
          <label className="form-field"><span>المحافظة</span><select value={governorate} onChange={(e)=>setGovernorate(e.target.value)}><option value="">اختر المحافظة</option>{['مسقط','ظفار','مسندم','البريمي','الداخلية','شمال الباطنة','جنوب الباطنة','شمال الشرقية','جنوب الشرقية','الظاهرة','الوسطى'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="form-field"><span>المؤهل العلمي أو الشرعي *</span><input value={qualification} onChange={(e)=>setQualification(e.target.value)} /></label>
          <label className="form-field"><span>التخصص أو مجال التدريس *</span><input value={specialty} onChange={(e)=>setSpecialty(e.target.value)} /></label>
          <label className="form-field"><span>سنوات الخبرة</span><input type="number" min="0" value={experience} onChange={(e)=>setExperience(e.target.value)} /></label>
          <label className="form-field"><span>المرفقات</span><div className="upload-placeholder"><FileCheck2 size={18}/><input type="file" onChange={(e)=>setCv(e.target.files?.[0] || null)} /><small>السيرة الذاتية والشهادات بحد أقصى 5 ميغابايت.</small></div></label>
        </div>
        <div className="preference-options">
          <label className={preference==='VOLUNTEER'?'preference-option selected':'preference-option'}><input type="radio" name="preference" value="VOLUNTEER" checked={preference==='VOLUNTEER'} onChange={(e)=>setPreference(e.target.value)}/><span><strong>التطوع</strong></span></label>
          <label className={preference==='PAID'?'preference-option selected':'preference-option'}><input type="radio" name="preference" value="PAID" checked={preference==='PAID'} onChange={(e)=>setPreference(e.target.value)}/><span><strong>بمقابل مادي</strong></span></label>
          <label className={preference==='OPEN_TO_DISCUSSION'?'preference-option selected':'preference-option'}><input type="radio" name="preference" value="OPEN_TO_DISCUSSION" checked={preference==='OPEN_TO_DISCUSSION'} onChange={(e)=>setPreference(e.target.value)}/><span><strong>يُحدد لاحقاً</strong></span></label>
        </div>
        <label className="form-field"><span>نبذة إضافية</span><textarea rows={4} value={notes} onChange={(e)=>setNotes(e.target.value)} /></label>
        {error && <div className="form-message">{error}</div>}
        <div className="application-policy"><ShieldCheck size={17}/><p>إرسال الطلب لا يعني القبول أو السماح بالتدريس.</p></div>
        <button className="btn btn-primary" type="submit">إرسال طلب الانضمام <ArrowRight size={14}/></button>
      </form>
    </section>
  </div></div>;
}

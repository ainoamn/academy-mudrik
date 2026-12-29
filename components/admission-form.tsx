'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { useLocale } from './locale-provider';
import { api } from '@/lib/api-client';

type Catalog = {
  programs: { id: string; code?: string; name: string }[];
  levels: { id: string; code?: string; name: string }[];
  courses: { id: string; code?: string; title: string }[];
};

const programEn: Record<string, string> = {
  'PRG-FOUND': 'Foundation and tajweed track',
  'PRG-HIFZ': 'Quran memorisation track',
  'PRG-REV': 'Review and consolidation track',
  'PRG-IJZ': 'Mutun and ijazah track',
};
const levelEn: Record<string, string> = {
  'LV-01': 'Foundation and reading',
  'LV-02': 'Beginner recitation and memorisation',
  'LV-03': 'Structured memorisation',
  'LV-04': 'Advanced tajweed and mastery',
  'LV-05': 'Ijazah and qira’at',
};
const courseEn: Record<string, string> = {
  'CR-101': 'Foundation circle for children',
  'CR-102': 'Correct recitation for young learners',
  'CR-201': 'Structured memorisation programme',
  'CR-202': 'Tajweed and mastery course',
};

export function AdmissionForm({ initialLevel = '', initialCourse = '' }: { initialLevel?: string; initialCourse?: string }) {
  const { locale, pick } = useLocale();
  const en = locale === 'en';
  const [sent, setSent] = useState(false);
  const [requestNumber, setRequestNumber] = useState('');
  const [name, setName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [phone, setPhone] = useState('');
  const [program, setProgram] = useState('');
  const [desiredLevel, setDesiredLevel] = useState(initialLevel);
  const [course, setCourse] = useState(initialCourse);
  const [studentAge, setStudentAge] = useState('');
  const [notes, setNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [audio, setAudio] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [catalog, setCatalog] = useState<Catalog>({ programs: [], levels: [], courses: [] });

  useEffect(() => {
    api<Catalog>('/api/catalog').then(setCatalog).catch(() => undefined);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) { setError(pick('يرجى إدخال اسم الطالب ورقم الهاتف.', 'Please enter the student name and phone number.')); return; }
    if (!termsAccepted) { setError(pick('يجب الموافقة على شروط القبول قبل إرسال الطلب.', 'You must accept the admission terms before sending the request.')); return; }
    setError('');
    try {
      let recitationFileId: string | undefined;
      if (audio) {
        const form = new FormData();
        form.append('file', audio);
        const uploaded = await api<{ fileId: string }>('/api/files', { method: 'POST', body: form });
        recitationFileId = uploaded.fileId;
      }
      const result = await api<{ requestNumber: string }>('/api/admissions', {
        method: 'POST',
        body: JSON.stringify({
          studentName: name,
          guardianName,
          guardianPhone: phone,
          ageBand: studentAge,
          programName: program,
          desiredLevel,
          courseTitle: course,
          notes,
          recitationFileId,
          termsAccepted,
        }),
      });
      setRequestNumber(result.requestNumber);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : pick('تعذر إرسال الطلب.', 'Could not send the request.'));
    }
  };

  return <div style={{minHeight:'100vh',padding:'22px 16px 50px'}}>
    <div className="container" style={{maxWidth:850}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:22,gap:10}}><Brand/><div style={{display:'flex',gap:8,alignItems:'center'}}><LanguageSwitcher /><Link href="/" className="text-link"><ArrowRight size={13} style={{display:'inline',verticalAlign:'middle'}}/> {pick('العودة إلى الموقع', 'Back to the site')}</Link></div></div>
      <div className="panel" style={{padding:28}}>
        {!sent ? <>
          <div style={{marginBottom:23}}><span className="section-kicker">{pick('الالتحاق بالأكاديمية', 'Join the academy')}</span><h1 style={{fontSize:25,color:'var(--green-950)',margin:'8px 0'}}>{pick('طلب تسجيل جديد', 'New registration request')}</h1><p style={{fontSize:11,color:'#88958d',margin:0}}>{pick('أدخل البيانات الأساسية، وسيتواصل فريق القبول معك لاستكمال إجراءات تحديد المستوى.', 'Enter the basic details. The admissions team will contact you to complete level placement.')}</p></div>
          <form onSubmit={submit}>
            <div className="section-list">
              <label className="form-field"><span>{pick('اسم الطالب الكامل *', 'Student full name *')}</span><input value={name} onChange={(e)=>setName(e.target.value)} placeholder={pick('الاسم الرباعي', 'Full name')}/></label>
              <label className="form-field"><span>{pick('اسم ولي الأمر', 'Parent name')}</span><input value={guardianName} onChange={(e)=>setGuardianName(e.target.value)} /></label>
              <label className="form-field"><span>{pick('رقم هاتف ولي الأمر *', 'Parent phone *')}</span><input value={phone} onChange={(e)=>setPhone(e.target.value)} placeholder="+968 XXXXXXXX"/></label>
              <label className="form-field"><span>{pick('البرنامج المطلوب', 'Requested programme')}</span><select value={program} onChange={(e)=>setProgram(e.target.value)}><option value="">{pick('اختر البرنامج', 'Choose a programme')}</option>{catalog.programs.map((item)=><option key={item.id} value={item.name}>{en ? (programEn[item.code || ''] || item.name) : item.name}</option>)}</select></label>
              <label className="form-field"><span>{pick('المستوى الذي ترغب في الالتحاق به', 'Desired level')}</span><select value={desiredLevel} onChange={(e)=>setDesiredLevel(e.target.value)}><option value="">{pick('أرغب في تحديده بعد التقييم', 'I prefer it to be set after assessment')}</option>{catalog.levels.map((item)=><option key={item.id} value={item.name}>{en ? (levelEn[item.code || ''] || item.name) : item.name}</option>)}</select></label>
              <label className="form-field"><span>{pick('الكورس المطلوب', 'Requested course')}</span><select value={course} onChange={(e)=>setCourse(e.target.value)}><option value="">{pick('اختر كورساً أو اتركه للمراجعة', 'Choose a course or leave it for review')}</option>{catalog.courses.map((item)=><option key={item.id} value={item.title}>{en ? (courseEn[item.code || ''] || item.title) : item.title}</option>)}</select></label>
              <label className="form-field"><span>{pick('الفئة العمرية', 'Age group')}</span><select value={studentAge} onChange={(e)=>setStudentAge(e.target.value)}><option value="">{pick('اختر الفئة العمرية', 'Choose an age group')}</option><option>{pick('أقل من ١٠ سنوات', 'Under 10')}</option><option>{pick('١٠–١٥ سنة', '10–15')}</option><option>{pick('١٦–٢٥ سنة', '16–25')}</option><option>{pick('أكثر من ٢٥ سنة', 'Over 25')}</option></select></label>
            </div>
            <label className="form-field"><span>{pick('ملاحظات إضافية (اختياري)', 'Additional notes (optional)')}</span><textarea value={notes} onChange={(e)=>setNotes(e.target.value)} rows={4} /></label>
            <label className="form-field"><span>{pick('تلاوة قصيرة لتحديد المستوى (اختياري)', 'Short recitation for placement (optional)')}</span><input type="file" accept="audio/*" onChange={(e)=>setAudio(e.target.files?.[0] || null)} /></label>
            <label className="form-field"><span><input type="checkbox" checked={termsAccepted} onChange={(e)=>setTermsAccepted(e.target.checked)} /> {pick('أوافق على ', 'I agree to ')}<Link href="/terms" className="text-link">{pick('شروط القبول والمتابعة', 'admission and follow-up terms')}</Link></span></label>
            {error && <div className="form-message" style={{background:'#fbefed',color:'#943e3e'}}>{error}</div>}
            <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:22}}><button className="btn btn-primary" type="submit">{pick('إرسال طلب الالتحاق', 'Send admission request')} <ArrowRight size={14}/></button><span style={{fontSize:9,color:'#98a39c'}}><ShieldCheck size={12} style={{display:'inline',verticalAlign:'middle'}}/> {pick('تحفظ البيانات بسرية وتستخدم لغرض القبول فقط.', 'Data is kept confidential and used only for admission.')}</span></div>
          </form>
        </> : <div className="empty-state" style={{padding:'45px 20px'}}><CheckCircle2 size={44} color="#39836d"/><h2 style={{fontSize:21,color:'var(--green-950)',margin:'13px 0 6px'}}>{pick('تم استلام طلبك', 'Your request was received')}</h2><p>{pick('شكراً ', 'Thank you ')}{name}. {pick('رقم الطلب: ', 'Request number: ')}<strong>{requestNumber}</strong>. {pick('المستوى المطلوب: ', 'Requested level: ')}{desiredLevel || pick('يحدد بعد التقييم', 'Set after assessment')}{pick('؛ الكورس: ', '; course: ')}{course || pick('يحدد لاحقاً', 'Set later')}.</p><Link href="/" className="btn btn-primary" style={{marginTop:20}}>{pick('العودة إلى الرئيسية', 'Back to home')}</Link></div>}
      </div>
    </div>
  </div>;
}

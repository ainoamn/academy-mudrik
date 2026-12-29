'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { api } from '@/lib/api-client';

type Catalog = {
  programs: { id: string; name: string }[];
  levels: { id: string; name: string }[];
  courses: { id: string; title: string }[];
};

export function AdmissionForm({ initialLevel = '', initialCourse = '' }: { initialLevel?: string; initialCourse?: string }) {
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
    if (!name.trim() || !phone.trim()) { setError('يرجى إدخال اسم الطالب ورقم الهاتف.'); return; }
    if (!termsAccepted) { setError('يجب الموافقة على شروط القبول قبل إرسال الطلب.'); return; }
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
      setError(err instanceof Error ? err.message : 'تعذر إرسال الطلب.');
    }
  };

  return <div style={{minHeight:'100vh',padding:'22px 16px 50px'}}>
    <div className="container" style={{maxWidth:850}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:22}}><Brand/><Link href="/" className="text-link"><ArrowRight size={13} style={{display:'inline',verticalAlign:'middle'}}/> العودة إلى الموقع</Link></div>
      <div className="panel" style={{padding:28}}>
        {!sent ? <>
          <div style={{marginBottom:23}}><span className="section-kicker">الالتحاق بالأكاديمية</span><h1 style={{fontSize:25,color:'var(--green-950)',margin:'8px 0'}}>طلب تسجيل جديد</h1><p style={{fontSize:11,color:'#88958d',margin:0}}>أدخل البيانات الأساسية، وسيتواصل فريق القبول معك لاستكمال إجراءات تحديد المستوى.</p></div>
          <form onSubmit={submit}>
            <div className="section-list">
              <label className="form-field"><span>اسم الطالب الكامل *</span><input value={name} onChange={(e)=>setName(e.target.value)} placeholder="الاسم الرباعي"/></label>
              <label className="form-field"><span>اسم ولي الأمر</span><input value={guardianName} onChange={(e)=>setGuardianName(e.target.value)} /></label>
              <label className="form-field"><span>رقم هاتف ولي الأمر *</span><input value={phone} onChange={(e)=>setPhone(e.target.value)} placeholder="+968 XXXXXXXX"/></label>
              <label className="form-field"><span>البرنامج المطلوب</span><select value={program} onChange={(e)=>setProgram(e.target.value)}><option value="">اختر البرنامج</option>{catalog.programs.map((item)=><option key={item.id}>{item.name}</option>)}</select></label>
              <label className="form-field"><span>المستوى الذي ترغب في الالتحاق به</span><select value={desiredLevel} onChange={(e)=>setDesiredLevel(e.target.value)}><option value="">أرغب في تحديده بعد التقييم</option>{catalog.levels.map((item)=><option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
              <label className="form-field"><span>الكورس المطلوب</span><select value={course} onChange={(e)=>setCourse(e.target.value)}><option value="">اختر كورساً أو اتركه للمراجعة</option>{catalog.courses.map((item)=><option key={item.id} value={item.title}>{item.title}</option>)}</select></label>
              <label className="form-field"><span>الفئة العمرية</span><select value={studentAge} onChange={(e)=>setStudentAge(e.target.value)}><option value="">اختر الفئة العمرية</option><option>أقل من ١٠ سنوات</option><option>١٠–١٥ سنة</option><option>١٦–٢٥ سنة</option><option>أكثر من ٢٥ سنة</option></select></label>
            </div>
            <label className="form-field"><span>ملاحظات إضافية (اختياري)</span><textarea value={notes} onChange={(e)=>setNotes(e.target.value)} rows={4} /></label>
            <label className="form-field"><span>تلاوة قصيرة لتحديد المستوى (اختياري)</span><input type="file" accept="audio/*" onChange={(e)=>setAudio(e.target.files?.[0] || null)} /></label>
            <label className="form-field"><span><input type="checkbox" checked={termsAccepted} onChange={(e)=>setTermsAccepted(e.target.checked)} /> أوافق على <Link href="/terms" className="text-link">شروط القبول والمتابعة</Link></span></label>
            {error && <div className="form-message" style={{background:'#fbefed',color:'#943e3e'}}>{error}</div>}
            <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:22}}><button className="btn btn-primary" type="submit">إرسال طلب الالتحاق <ArrowRight size={14}/></button><span style={{fontSize:9,color:'#98a39c'}}><ShieldCheck size={12} style={{display:'inline',verticalAlign:'middle'}}/> تحفظ البيانات بسرية وتستخدم لغرض القبول فقط.</span></div>
          </form>
        </> : <div className="empty-state" style={{padding:'45px 20px'}}><CheckCircle2 size={44} color="#39836d"/><h2 style={{fontSize:21,color:'var(--green-950)',margin:'13px 0 6px'}}>تم استلام طلبك</h2><p>شكراً {name}. رقم الطلب: <strong>{requestNumber}</strong>. المستوى المطلوب: {desiredLevel || 'يحدد بعد التقييم'}؛ الكورس: {course || 'يحدد لاحقاً'}.</p><Link href="/" className="btn btn-primary" style={{marginTop:20}}>العودة إلى الرئيسية</Link></div>}
      </div>
    </div>
  </div>;
}

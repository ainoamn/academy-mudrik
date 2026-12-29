'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LiveKitRoom, VideoConference, RoomAudioRenderer } from '@livekit/components-react';
import '@livekit/components-styles';
import { ArrowRight, Camera, LockKeyhole, ShieldCheck, Video } from 'lucide-react';

export function LiveClassroom({ roomCode }: { roomCode: string }) {
  const [token,setToken]=useState<string|null>(null);
  const [serverUrl,setServerUrl]=useState<string|null>(null);
  const [message,setMessage]=useState('جارٍ التحقق من صلاحية دخولك إلى الفصل...');
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    let active=true;
    async function connect(){
      try{
        const response=await fetch('/api/livekit/token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({roomCode})});
        const result=await response.json();
        if(!active)return;
        if(!response.ok){setMessage(result.message||'تعذر إصدار تصريح الدخول.');return;}
        setToken(result.token);setServerUrl(result.serverUrl);
      }catch{
        if(active)setMessage('تعذر الاتصال بخدمة الفصول المباشرة. تحقق من إعدادات الخادم.');
      }finally{if(active)setLoading(false);}
    }
    connect();
    return ()=>{active=false;};
  },[roomCode]);

  if(token&&serverUrl)return <div className="livekit-frame" data-lk-theme="default"><LiveKitRoom token={token} serverUrl={serverUrl} connect audio video><VideoConference/><RoomAudioRenderer/></LiveKitRoom></div>;

  return <div className="classroom-gate"><div className="classroom-gate-mark"><Video size={28}/></div><span className="section-kicker">الفصل الافتراضي · أكاديمية مدرك</span><h1>الدخول إلى الحلقة المباشرة</h1><p>{loading?'يرجى الانتظار أثناء التحقق من صلاحيات حسابك.':message}</p><div className="classroom-code">رمز الفصل: <strong>{roomCode}</strong></div><div className="classroom-security"><div><LockKeyhole size={16}/><span>دخول مقيّد للمصرح لهم فقط</span></div><div><ShieldCheck size={16}/><span>حماية بيانات الطلاب وموافقة ولي الأمر</span></div><div><Camera size={16}/><span>يتم طلب إذن الكاميرا والميكروفون عند السماح بالدخول</span></div></div><Link href="/student/my-groups" className="btn btn-secondary"><ArrowRight size={14}/> العودة إلى مجموعاتي</Link><small>هذه الواجهة جاهزة للربط. إصدار رموز الدخول معطّل عمداً إلى أن يكتمل نظام المصادقة والتحقق من العضوية.</small></div>;
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LiveKitRoom, VideoConference, RoomAudioRenderer } from '@livekit/components-react';
import '@livekit/components-styles';
import { ArrowRight, Camera, LockKeyhole, ShieldCheck, Video } from 'lucide-react';
import { useLocale } from './locale-provider';

export function LiveClassroom({ roomCode }: { roomCode: string }) {
  const { t } = useLocale();
  const [token,setToken]=useState<string|null>(null);
  const [serverUrl,setServerUrl]=useState<string|null>(null);
  const [message,setMessage]=useState(t('classroomChecking'));
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    let active=true;
    async function connect(){
      try{
        const response=await fetch('/api/livekit/token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({roomCode})});
        const result=await response.json();
        if(!active)return;
        if(!response.ok){setMessage(result.message||t('classroomDenied'));return;}
        setToken(result.token);setServerUrl(result.serverUrl);
      }catch{
        if(active)setMessage(t('classroomDown'));
      }finally{if(active)setLoading(false);}
    }
    connect();
    return ()=>{active=false;};
  },[roomCode, t]);

  if(token&&serverUrl)return <div className="livekit-frame" data-lk-theme="default"><LiveKitRoom token={token} serverUrl={serverUrl} connect audio video><VideoConference/><RoomAudioRenderer/></LiveKitRoom></div>;

  return <div className="classroom-gate"><div className="classroom-gate-mark"><Video size={28}/></div><span className="section-kicker">{t('classroomKicker')}</span><h1>{t('classroomTitle')}</h1><p>{loading?t('classroomWait'):message}</p><div className="classroom-code">{t('roomCode')} <strong>{roomCode}</strong></div><div className="classroom-security"><div><LockKeyhole size={16}/><span>{t('classroomAuth')}</span></div><div><ShieldCheck size={16}/><span>{t('classroomPrivacy')}</span></div><div><Camera size={16}/><span>{t('classroomMedia')}</span></div></div><Link href="/student/my-groups" className="btn btn-secondary"><ArrowRight size={14}/> {t('backGroups')}</Link><small>{t('classroomReady')}</small></div>;
}

'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { Check, ClipboardCheck, Info } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useLocale } from './locale-provider';

type Level = { id: string; name: string; description: string | null };

export function StudentLevelSelection() {
  const { pick } = useLocale();
  const [levels, setLevels] = useState<Level[]>([]);
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState(pick('الطالب', 'Student'));
  const [pending, setPending] = useState<{ id: string; recommendationReason?: string | null; recommendedLevel?: { name: string } | null; status: string } | null>(null);

  useEffect(() => {
    Promise.all([
      api<{ levels: Level[] }>('/api/levels'),
      api<{ student: { name: string }; placements: typeof pending[] }>('/api/students/me'),
    ]).then(([catalog, me]) => {
      setLevels(catalog.levels);
      setSelected(catalog.levels[0]?.id || '');
      setName(me.student.name);
      const awaiting = (me.placements as { status: string }[]).find((p) => p.status === 'AWAITING_CONFIRMATION');
      setPending((awaiting as typeof pending) || null);
    }).catch((err) => setMessage(err.message));
  }, []);

  async function submit() {
    try {
      await api('/api/students/placement', { method: 'POST', body: JSON.stringify({ requestedLevelId: selected }) });
      setMessage(pick('تم حفظ اختيارك وإرساله للتقييم. لن يُعتمد المستوى إلا بعد مراجعة المختص.', 'Your choice was saved and sent for assessment. The level is approved only after specialist review.'));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : pick('تعذر حفظ الاختيار.', 'Could not save the choice.'));
    }
  }

  async function confirm(accepted: boolean) {
    if (!pending) return;
    await api('/api/students/placement', { method: 'POST', body: JSON.stringify({ action: 'confirm', placementId: pending.id, accepted }) });
    setMessage(accepted ? pick('تم تأكيد المستوى الموصى به.', 'Recommended level confirmed.') : pick('تم الإبقاء على المستوى الذي اخترته.', 'Your chosen level was kept.'));
    setPending(null);
  }

  return <DashboardShell role="student" activePath="/student/level" title={pick('اختيار المستوى التعليمي', 'Choose a learning level')} subtitle={pick('اختر المستوى الذي ترغب في الالتحاق به، وسيتم تقييم مدى مناسبته قبل اعتماده.', 'Choose the level you want to join. Suitability is assessed before approval.')} userName={name}>
    {pending && <div className="callout"><div><strong>{pick('توصية بمستوى مختلف: ', 'A different level is recommended: ')}{pending.recommendedLevel?.name}</strong><p>{pending.recommendationReason}</p></div><div><button className="btn btn-primary" onClick={() => confirm(true)}>{pick('الموافقة', 'Accept')}</button> <button className="btn btn-secondary" onClick={() => confirm(false)}>{pick('الإبقاء على اختياري', 'Keep my choice')}</button></div></div>}
    <div className="level-selection-layout">
      <section className="panel"><div className="panel-head"><div><h2>{pick('المستويات المتاحة', 'Available levels')}</h2></div></div>
        <div className="student-level-list">{levels.map((level, index) => <button type="button" key={level.id} className={`student-level-choice ${selected === level.id ? 'active' : ''}`} onClick={() => setSelected(level.id)}><span className="level-step">{String(index + 1).padStart(2, '0')}</span><span className="student-level-copy"><strong>{level.name}</strong><small>{level.description}</small></span><span className="level-radio">{selected === level.id && <Check size={14} />}</span></button>)}</div>
        <button className="btn btn-primary" style={{ marginTop: 18 }} onClick={submit}>{pick('إرسال اختياري للتقييم', 'Send my choice for assessment')}</button>
        {message && <div className="form-message" style={{ marginTop: 14 }}>{message}</div>}
      </section>
      <aside className="panel level-guidance"><span className="guidance-icon"><ClipboardCheck size={20} /></span><h2>{pick('كيف يتم اعتماد المستوى؟', 'How is the level approved?')}</h2><ol><li>{pick('تحديد المستوى المرغوب.', 'Choose the desired level.')}</li><li>{pick('اختبار تحديد المستوى.', 'Take the placement test.')}</li><li>{pick('مراجعة النتيجة من المختص.', 'A specialist reviews the result.')}</li><li>{pick('اعتماد المستوى أو اقتراح بديل مع التأكيد.', 'Approve the level or suggest an alternative for confirmation.')}</li></ol><div className="policy-note"><Info size={16} /><p>{pick('لن يتم تغيير اختيار الطالب تلقائياً.', 'The student’s choice is not changed automatically.')}</p></div></aside>
    </div>
  </DashboardShell>;
}

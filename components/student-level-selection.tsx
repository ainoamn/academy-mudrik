'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { Check, ClipboardCheck, Info } from 'lucide-react';
import { api } from '@/lib/api-client';

type Level = { id: string; name: string; description: string | null };

export function StudentLevelSelection() {
  const [levels, setLevels] = useState<Level[]>([]);
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('الطالب');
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
      setMessage('تم حفظ اختيارك وإرساله للتقييم. لن يُعتمد المستوى إلا بعد مراجعة المختص.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'تعذر حفظ الاختيار.');
    }
  }

  async function confirm(accepted: boolean) {
    if (!pending) return;
    await api('/api/students/placement', { method: 'POST', body: JSON.stringify({ action: 'confirm', placementId: pending.id, accepted }) });
    setMessage(accepted ? 'تم تأكيد المستوى الموصى به.' : 'تم الإبقاء على المستوى الذي اخترته.');
    setPending(null);
  }

  return <DashboardShell role="student" activePath="/student/level" title="اختيار المستوى التعليمي" subtitle="اختر المستوى الذي ترغب في الالتحاق به، وسيتم تقييم مدى مناسبته قبل اعتماده." userName={name}>
    {pending && <div className="callout"><div><strong>توصية بمستوى مختلف: {pending.recommendedLevel?.name}</strong><p>{pending.recommendationReason}</p></div><div><button className="btn btn-primary" onClick={() => confirm(true)}>الموافقة</button> <button className="btn btn-secondary" onClick={() => confirm(false)}>الإبقاء على اختياري</button></div></div>}
    <div className="level-selection-layout">
      <section className="panel"><div className="panel-head"><div><h2>المستويات المتاحة</h2></div></div>
        <div className="student-level-list">{levels.map((level, index) => <button type="button" key={level.id} className={`student-level-choice ${selected === level.id ? 'active' : ''}`} onClick={() => setSelected(level.id)}><span className="level-step">{String(index + 1).padStart(2, '0')}</span><span className="student-level-copy"><strong>{level.name}</strong><small>{level.description}</small></span><span className="level-radio">{selected === level.id && <Check size={14} />}</span></button>)}</div>
        <button className="btn btn-primary" style={{ marginTop: 18 }} onClick={submit}>إرسال اختياري للتقييم</button>
        {message && <div className="form-message" style={{ marginTop: 14 }}>{message}</div>}
      </section>
      <aside className="panel level-guidance"><span className="guidance-icon"><ClipboardCheck size={20} /></span><h2>كيف يتم اعتماد المستوى؟</h2><ol><li>تحديد المستوى المرغوب.</li><li>اختبار تحديد المستوى.</li><li>مراجعة النتيجة من المختص.</li><li>اعتماد المستوى أو اقتراح بديل مع التأكيد.</li></ol><div className="policy-note"><Info size={16} /><p>لن يتم تغيير اختيار الطالب تلقائياً.</p></div></aside>
    </div>
  </DashboardShell>;
}

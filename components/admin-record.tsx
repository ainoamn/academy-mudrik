'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from './dashboard-shell';
import { api } from '@/lib/api-client';
import { useLiveQuery } from '@/lib/use-live-query';
import { useLocale } from './locale-provider';

type Payload = { kind: string; record: any };

function fmt(value: unknown) {
  if (!value) return '—';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('ar-OM');
}

function Field({ label, value }: { label: string; value: unknown }) {
  return <div className="record-field"><small>{label}</small><strong>{value == null || value === '' ? '—' : String(value)}</strong></div>;
}

export function AdminRecordPage({ section, id }: { section: string; id: string }) {
  const { pick } = useLocale();
  const { data, error, load } = useLiveQuery<Payload>(`/api/admin/console?section=${section}&id=${id}`);
  const [message, setMessage] = useState('');

  const title = data?.record?.fullName || data?.record?.name || data?.record?.title || data?.record?.studentName || data?.record?.student?.name || data?.record?.course || data?.record?.requestNumber || data?.record?.titleAr || pick('ملف السجل', 'Record file');
  return (
    <DashboardShell role="admin" activePath={`/ADMIN/${section}`} title={title} subtitle={pick('الملف التشغيلي الكامل', 'Complete operational record')} userName={pick('مدير الأكاديمية', 'Academy admin')}>
      <div className="record-toolbar">
        <Link className="btn btn-secondary" href={`/ADMIN/${section}`}>{pick('العودة للقائمة', 'Back to list')}</Link>
      </div>
      {(error || message) && <div className="form-message">{error || message}</div>}
      {!data && !error && <p className="muted">{pick('جارٍ تحميل الملف...', 'Loading record...')}</p>}
      {data?.kind === 'student' && <StudentRecord record={data.record} reload={load} setMessage={setMessage} />}
      {data?.kind === 'teacher' && <TeacherRecord record={data.record} reload={load} setMessage={setMessage} />}
      {data?.kind === 'parent' && <ParentRecord record={data.record} reload={load} setMessage={setMessage} />}
      {data?.kind === 'staff' && <StaffRecord record={data.record} />}
      {data?.kind === 'group' && <GroupRecord record={data.record} />}
      {data?.kind === 'subscription' && <SubscriptionRecord record={data.record} />}
      {data?.kind === 'package' && <PackageRecord record={data.record} />}
      {data?.kind === 'workshop' && <WorkshopRecord record={data.record} />}
      {data?.kind === 'evaluation' && <EvaluationRecord record={data.record} />}
      {data?.kind === 'admission' && <AdmissionRecord record={data.record} />}
      {data?.kind === 'website' && <WebsiteRecord record={data.record} />}
    </DashboardShell>
  );
}

function StudentRecord({ record, reload, setMessage }: { record: any; reload: () => Promise<void>; setMessage: (value: string) => void }) {
  const { pick } = useLocale();
  const [form, setForm] = useState({
    fullName: record.fullName || '',
    governorate: record.governorate || '',
    wilayat: record.wilayat || '',
    learningNotes: record.notes || '',
    academicStatus: record.academicStatus || 'ACTIVE',
  });
  useEffect(() => {
    setForm({
      fullName: record.fullName || '',
      governorate: record.governorate || '',
      wilayat: record.wilayat || '',
      learningNotes: record.notes || '',
      academicStatus: record.academicStatus || 'ACTIVE',
    });
  }, [record.fullName, record.governorate, record.wilayat, record.notes, record.academicStatus]);
  const [link, setLink] = useState({ parentId: '', relationship: 'ولي أمر' });
  const parentsQuery = useLiveQuery<{ parents: any[] }>('/api/admin/console?section=parents');
  const parents = parentsQuery.data?.parents || [];
  const approved = (record.courses || []).filter((row: any) => row.outcome === 'PASSED' || row.status === 'ACTIVE');
  const completed = (record.courses || []).filter((row: any) => row.status === 'COMPLETED' || row.outcome === 'PASSED');
  return <>
    <div className="record-metrics">
      <div className="metric-card"><strong>{record.finance?.paid || '0.000'}</strong><small>{pick('المدفوع', 'Paid')}</small></div>
      <div className="metric-card"><strong>{record.finance?.due || '0.000'}</strong><small>{pick('المتبقي', 'Due')}</small></div>
      <div className="metric-card"><strong>{record.finance?.overdue || '0.000'}</strong><small>{pick('المتأخر', 'Overdue')}</small></div>
      <div className="metric-card"><strong>{record.attendance?.presentHours ?? 0}</strong><small>{pick('ساعات الحضور', 'Present hours')}</small></div>
      <div className="metric-card"><strong>{record.attendance?.absentHours ?? 0}</strong><small>{pick('ساعات الغياب', 'Absent hours')}</small></div>
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('بيانات الطالب', 'Student data')}</h2></div></div>
      <div className="record-grid">
        <Field label={pick('الرقم', 'Code')} value={record.code} />
        <Field label={pick('رمز الربط', 'Link PIN')} value={record.pin} />
        <Field label={pick('الهاتف', 'Phone')} value={record.phone} />
        <Field label={pick('البريد', 'Email')} value={record.email} />
        <Field label={pick('تاريخ الميلاد', 'Date of birth')} value={fmt(record.dateOfBirth)} />
        <Field label={pick('الجنس', 'Gender')} value={record.gender} />
        <Field label={pick('المستوى الحالي', 'Current level')} value={record.currentLevel} />
        <Field label={pick('المستوى المطلوب', 'Requested level')} value={record.requestedLevel} />
        <Field label={pick('أين وصل', 'Progress')} value={record.latestProgress} />
        <Field label={pick('حالة الحساب', 'Account status')} value={record.accountStatus} />
      </div>
      <div className="admin-form-grid" style={{ marginTop: 14 }}>
        <label className="form-field"><span>{pick('الاسم', 'Name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('المحافظة', 'Governorate')}</span><input value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الولاية', 'Wilayat')}</span><input value={form.wilayat} onChange={(e) => setForm({ ...form, wilayat: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الحالة الأكاديمية', 'Academic status')}</span><select value={form.academicStatus} onChange={(e) => setForm({ ...form, academicStatus: e.target.value })}>
          <option value="ACTIVE">{pick('نشط', 'Active')}</option>
          <option value="WARNED">{pick('منبّه', 'Warned')}</option>
          <option value="EXCLUSION_RECOMMENDED">{pick('موصى بالاستبعاد', 'Exclusion recommended')}</option>
          <option value="EXCLUDED">{pick('مستبعد', 'Excluded')}</option>
        </select></label>
        <label className="form-field"><span>{pick('ملاحظات التعلم', 'Learning notes')}</span><textarea value={form.learningNotes} onChange={(e) => setForm({ ...form, learningNotes: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await api('/api/admin/console', { method: 'POST', body: JSON.stringify({ action: 'updateStudent', id: record.id, ...form }) }); setMessage(pick('تم حفظ ملف الطالب.', 'Student file saved.')); await reload(); }}>{pick('حفظ البيانات', 'Save data')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('ولي الأمر والارتباط', 'Parent and linkage')}</h2></div></div>
      {(record.parents || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/parents/${row.id}`}>{row.name}</Link></strong><small>{row.relationship || pick('ولي أمر', 'Parent')} · {row.phone} · {row.verified ? pick('موثّق', 'Verified') : pick('غير موثّق', 'Unverified')}</small></div></div>)}
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('ولي الأمر', 'Parent')}</span><select value={link.parentId} onChange={(e) => setLink({ ...link, parentId: e.target.value })}><option value="">{pick('اختر ولي أمر', 'Choose a parent')}</option>{parents.map((row) => <option key={row.id} value={row.id}>{row.fullName}</option>)}</select></label>
        <label className="form-field"><span>{pick('صلة القرابة', 'Relationship')}</span><input value={link.relationship} onChange={(e) => setLink({ ...link, relationship: e.target.value })} /></label>
      </div>
      <button className="btn btn-secondary" onClick={async () => { await api('/api/admin/console', { method: 'POST', body: JSON.stringify({ action: 'linkParentStudent', studentId: record.id, ...link, isPrimary: true }) }); setMessage(pick('تم ربط ولي الأمر.', 'Parent linked.')); await reload(); }}>{pick('ربط ولي الأمر', 'Link parent')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الاشتراك والمالية', 'Subscription and finance')}</h2></div></div>
      {(record.subscriptions || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/subscriptions/${row.id}`}>{row.course}</Link></strong><small>{row.amount} · {row.cycle} · {row.status}</small></div></div>)}
      {(record.invoices || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.number}</strong><small>{row.total} · {row.status} · {row.payer}</small></div></div>)}
      {(record.payments || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.reference}</strong><small>{row.amount} · {row.status} · {row.payer}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('المدرسون والحلقات', 'Teachers and circles')}</h2></div></div>
      {(record.teachers || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/teachers/${row.id}`}>{row.name}</Link></strong><small>{row.phone}</small></div></div>)}
      {(record.groups || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/groups/${row.id}`}>{row.name}</Link></strong><small>{row.teacher} · {row.level || '—'} · {row.status}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('المقررات المعتمدة والمكمّلة', 'Approved and completed courses')}</h2></div></div>
      <p className="muted">{pick('المعتمدة', 'Approved')}: {approved.map((row: any) => row.title).join('، ') || '—'}</p>
      <p className="muted">{pick('المكمّلة', 'Completed')}: {completed.map((row: any) => row.title).join('، ') || '—'}</p>
      {(record.courses || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.kind} · {row.status} · {row.outcome} · {row.score || '—'}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الحضور والتقييم والتقدم', 'Attendance, evaluation, and progress')}</h2></div></div>
      <div className="record-grid">
        <Field label={pick('حصص الحضور', 'Present sessions')} value={record.attendance?.present} />
        <Field label={pick('حصص الغياب', 'Absent sessions')} value={record.attendance?.absent} />
        <Field label={pick('التأخير', 'Late')} value={record.attendance?.late} />
        <Field label={pick('بعذر', 'Excused')} value={record.attendance?.excused} />
      </div>
      {(record.attendanceLog || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.session}</strong><small>{row.status} · {row.teacher} · {fmt(row.at)}</small></div></div>)}
      {(record.assessments || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.type} · {row.score || '—'}</strong><small>{row.grade || ''} · {row.teacher} · {fmt(row.at)}</small></div></div>)}
      {(record.progress || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.type} · {pick('سورة', 'Surah')} {row.surah}</strong><small>{row.from}-{row.to} · {row.teacher}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الواجبات والشهادات والتنبيهات', 'Homework, certificates, and alerts')}</h2></div></div>
      {(record.homework || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.status} · {row.teacher}</small></div></div>)}
      {(record.certificates || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.number} · {row.status}</small></div></div>)}
      {(record.alerts || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.type} · {row.severity}</small></div></div>)}
      {(record.plans || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.progress}% · {row.newTarget || '—'}</small></div></div>)}
      {(record.wird || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{fmt(row.date)}</strong><small>{row.status} · {row.confirmed ? pick('أكّده ولي الأمر', 'Parent confirmed') : pick('بانتظار التأكيد', 'Awaiting confirmation')}</small></div></div>)}
      {(record.placements || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.status}</strong><small>{row.requested} → {row.approved || row.recommended || '—'}</small></div></div>)}
      {(record.consents || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.type}</strong><small>{row.granted ? pick('موافق', 'Granted') : pick('غير موافق', 'Not granted')}</small></div></div>)}
    </section>
  </>;
}

function TeacherRecord({ record, reload, setMessage }: { record: any; reload: () => Promise<void>; setMessage: (value: string) => void }) {
  const { pick } = useLocale();
  const [contract, setContract] = useState({ payModel: record.contract?.payModel || 'VOLUNTEER', rateAmount: record.contract?.rateAmount || '0.000', notes: record.contract?.notes || '' });
  useEffect(() => {
    setContract({ payModel: record.contract?.payModel || 'VOLUNTEER', rateAmount: record.contract?.rateAmount || '0.000', notes: record.contract?.notes || '' });
  }, [record.contract?.payModel, record.contract?.rateAmount, record.contract?.notes]);
  const [payout, setPayout] = useState({ amount: '0.000', hoursTaught: '0', sessionsCount: '0' });
  const payLabel: Record<string, string> = {
    VOLUNTEER: pick('تطوع', 'Volunteer'),
    PER_SESSION: pick('بالحصة', 'Per session'),
    PER_HOUR: pick('بالساعة', 'Per hour'),
    PER_COURSE: pick('بالدورة', 'Per course'),
    CUSTOM: pick('راتب / مخصص', 'Salary / custom'),
  };
  return <>
    <div className="record-metrics">
      <div className="metric-card"><strong>{record.finance?.earned || '0.000'}</strong><small>{pick('الاستحقاق', 'Entitled')}</small></div>
      <div className="metric-card"><strong>{record.finance?.paid || '0.000'}</strong><small>{pick('المقبوض', 'Received')}</small></div>
      <div className="metric-card"><strong>{record.finance?.remaining || '0.000'}</strong><small>{pick('المتبقي', 'Remaining')}</small></div>
      <div className="metric-card"><strong>{record.evaluation ?? '—'}</strong><small>{pick('التقييم', 'Evaluation')}</small></div>
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('بيانات المدرس', 'Teacher data')}</h2></div></div>
      <div className="record-grid">
        <Field label={pick('الرمز', 'Code')} value={record.staffCode} />
        <Field label={pick('الهاتف', 'Phone')} value={record.phone} />
        <Field label={pick('البريد', 'Email')} value={record.email} />
        <Field label={pick('الحالة', 'Status')} value={record.status} />
        <Field label={pick('التوظيف', 'Employment')} value={record.employmentStatus} />
        <Field label={pick('التفضيل', 'Preference')} value={record.preference} />
        <Field label={pick('المؤهلات', 'Qualifications')} value={record.qualifications} />
        <Field label={pick('التخصصات', 'Specializations')} value={(record.specializations || []).join('، ')} />
      </div>
      <p className="muted">{record.biography || pick('لا توجد نبذة.', 'No biography.')}</p>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الاستحقاق والتعاقد', 'Compensation and contract')}</h2></div></div>
      <p className="muted">{pick('النموذج الحالي', 'Current model')}: {payLabel[record.contract?.payModel] || record.contract?.payModel || pick('غير محدد', 'Not set')} · {record.contract?.rateAmount || '—'}</p>
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('نموذج الدفع', 'Pay model')}</span><select value={contract.payModel} onChange={(e) => setContract({ ...contract, payModel: e.target.value })}>
          {Object.entries(payLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="form-field"><span>{pick('المبلغ / الراتب', 'Amount / salary')}</span><input value={contract.rateAmount} onChange={(e) => setContract({ ...contract, rateAmount: e.target.value })} /></label>
        <label className="form-field"><span>{pick('ملاحظات العقد', 'Contract notes')}</span><input value={contract.notes} onChange={(e) => setContract({ ...contract, notes: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await api('/api/admin/console', { method: 'POST', body: JSON.stringify({ action: 'updateTeacherContract', teacherId: record.id, ...contract }) }); setMessage(pick('تم حفظ العقد.', 'Contract saved.')); await reload(); }}>{pick('حفظ العقد', 'Save contract')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الطلبة ووقت كل طالب والمرتبة', 'Students, time with each student, and rank')}</h2></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('المرتبة', 'Rank')}</th><th>{pick('الطالب', 'Student')}</th><th>{pick('الساعات', 'Hours')}</th><th>{pick('الحصص', 'Sessions')}</th><th>{pick('التقييم', 'Score')}</th><th>{pick('الحلقات', 'Circles')}</th></tr></thead><tbody>
        {(record.students || []).map((row: any) => <tr key={row.id}><td>{row.rank}</td><td><Link href={`/ADMIN/students/${row.id}`}>{row.name}</Link></td><td>{row.hours}</td><td>{row.sessions}</td><td>{row.avgScore ?? '—'}</td><td>{row.groups.join('، ')}</td></tr>)}
      </tbody></table></div>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('المستحقات والصرف', 'Entitlements and payouts')}</h2></div></div>
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('المبلغ', 'Amount')}</span><input value={payout.amount} onChange={(e) => setPayout({ ...payout, amount: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الساعات', 'Hours')}</span><input value={payout.hoursTaught} onChange={(e) => setPayout({ ...payout, hoursTaught: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الحصص', 'Sessions')}</span><input value={payout.sessionsCount} onChange={(e) => setPayout({ ...payout, sessionsCount: e.target.value })} /></label>
      </div>
      <button className="btn btn-secondary" onClick={async () => { await api('/api/admin/console', { method: 'POST', body: JSON.stringify({ action: 'createPayout', teacherId: record.id, ...payout }) }); setMessage(pick('أُضيف الاستحقاق.', 'Entitlement added.')); await reload(); }}>{pick('إضافة استحقاق', 'Add entitlement')}</button>
      {(record.payouts || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.net} · {row.status}</strong><small>{fmt(row.periodStart)} - {fmt(row.periodEnd)} · {row.hours} {pick('ساعة', 'hours')}</small></div>
        {row.status !== 'PAID' && <button className="action-btn" onClick={async () => { await api('/api/admin/console', { method: 'POST', body: JSON.stringify({ action: 'markPayoutPaid', id: row.id }) }); await reload(); }}>{pick('تسجيل القبض', 'Mark paid')}</button>}
      </div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('التنبيهات والحلقات', 'Alerts and circles')}</h2></div></div>
      {(record.groups || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/groups/${row.id}`}>{row.name}</Link></strong><small>{row.students} · {row.status}</small></div></div>)}
      {(record.alerts || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.body}</small></div></div>)}
    </section>
  </>;
}

function ParentRecord({ record, reload, setMessage }: { record: any; reload: () => Promise<void>; setMessage: (value: string) => void }) {
  const { pick } = useLocale();
  const [form, setForm] = useState({ fullName: record.fullName || '', email: record.email || '', occupation: record.occupation || '', nationalId: record.nationalId || '', status: record.status || 'ACTIVE' });
  useEffect(() => {
    setForm({ fullName: record.fullName || '', email: record.email || '', occupation: record.occupation || '', nationalId: record.nationalId || '', status: record.status || 'ACTIVE' });
  }, [record.fullName, record.email, record.occupation, record.nationalId, record.status]);
  return <>
    <div className="record-metrics">
      <div className="metric-card"><strong>{record.children?.length || 0}</strong><small>{pick('الأبناء', 'Children')}</small></div>
      <div className="metric-card"><strong>{record.finance?.paid || '0.000'}</strong><small>{pick('المدفوع', 'Paid')}</small></div>
      <div className="metric-card"><strong>{record.finance?.due || '0.000'}</strong><small>{pick('المتبقي', 'Due')}</small></div>
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>{pick('بيانات ولي الأمر', 'Parent data')}</h2></div></div>
      <div className="record-grid">
        <Field label={pick('الهاتف', 'Phone')} value={record.phone} />
        <Field label={pick('آخر دخول', 'Last login')} value={fmt(record.lastLoginAt)} />
      </div>
      <div className="admin-form-grid">
        <label className="form-field"><span>{pick('الاسم', 'Name')}</span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
        <label className="form-field"><span>{pick('البريد', 'Email')}</span><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label className="form-field"><span>{pick('المهنة', 'Occupation')}</span><input value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} /></label>
        <label className="form-field"><span>{pick('الرقم المدني', 'National ID')}</span><input value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value })} /></label>
      </div>
      <button className="btn btn-primary" onClick={async () => { await api('/api/admin/console', { method: 'POST', body: JSON.stringify({ action: 'updateParent', id: record.id, ...form }) }); setMessage(pick('تم حفظ ملف ولي الأمر.', 'Parent file saved.')); await reload(); }}>{pick('حفظ البيانات', 'Save data')}</button>
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الأبناء المرتبطون', 'Linked children')}</h2></div></div>
      {(record.children || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/students/${row.id}`}>{row.name}</Link></strong><small>{row.code} · {row.level || '—'} · {row.relationship || ''} · {pick('مدفوع', 'Paid')} {row.finance?.paid} · {pick('متبقي', 'Due')} {row.finance?.due}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('المدفوعات والفواتير', 'Payments and invoices')}</h2></div></div>
      {(record.invoices || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.number}</strong><small>{row.student} · {row.total} · {row.status}</small></div></div>)}
      {(record.payments || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.reference}</strong><small>{row.student} · {row.amount} · {row.status}</small></div></div>)}
      {(record.alerts || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.body}</small></div></div>)}
    </section>
  </>;
}

function StaffRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-grid">
      <Field label={pick('الهاتف', 'Phone')} value={record.phone} />
      <Field label={pick('البريد', 'Email')} value={record.email} />
      <Field label={pick('الدور', 'Role')} value={record.role} />
      <Field label={pick('الحالة', 'Status')} value={record.status} />
      <Field label={pick('آخر دخول', 'Last login')} value={fmt(record.lastLoginAt)} />
      <Field label={pick('تاريخ الإنشاء', 'Created')} value={fmt(record.createdAt)} />
    </div>
    {(record.alerts || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{row.body}</small></div></div>)}
    {(record.sessions || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{fmt(row.at)}</strong><small>{row.ip || '—'} · {row.revoked ? pick('ملغاة', 'Revoked') : pick('جلسة', 'Session')}</small></div></div>)}
  </section>;
}

function GroupRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <>
    <section className="panel">
      <div className="record-grid">
        <Field label={pick('الرمز', 'Code')} value={record.code} />
        <Field label={pick('المدرس', 'Teacher')} value={record.teacher?.name} />
        <Field label={pick('البرنامج', 'Programme')} value={record.program} />
        <Field label={pick('المستوى', 'Level')} value={record.level} />
        <Field label={pick('السعة', 'Capacity')} value={`${record.students?.length || 0}/${record.capacity}`} />
        <Field label={pick('الحالة', 'Status')} value={record.status} />
      </div>
      {(record.schedules || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.startTime}</strong><small>{pick('اليوم', 'Day')} {row.dayOfWeek} · {row.durationMinutes} {pick('دقيقة', 'min')}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('طلاب الحلقة', 'Circle students')}</h2></div></div>
      {(record.students || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/students/${row.id}`}>{row.name}</Link></strong><small>{row.code} · {row.level || '—'} · {row.status}</small></div></div>)}
    </section>
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head"><div><h2>{pick('الحصص والحضور', 'Sessions and attendance')}</h2></div></div>
      {(record.sessions || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.title}</strong><small>{fmt(row.at)} · {row.status} · {pick('حضور', 'Present')} {row.present} · {pick('غياب', 'Absent')} {row.absent}</small></div></div>)}
    </section>
  </>;
}

function SubscriptionRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-metrics">
      <div className="metric-card"><strong>{record.amount}</strong><small>{pick('قيمة الاشتراك', 'Subscription amount')}</small></div>
      <div className="metric-card"><strong>{record.finance?.paid}</strong><small>{pick('المدفوع', 'Paid')}</small></div>
      <div className="metric-card"><strong>{record.finance?.due}</strong><small>{pick('المتبقي', 'Due')}</small></div>
    </div>
    <div className="record-grid">
      <Field label={pick('الطالب', 'Student')} value={record.student?.name} />
      <Field label={pick('الكورس', 'Course')} value={record.course} />
      <Field label={pick('الدورة', 'Cycle')} value={record.cycle} />
      <Field label={pick('الحالة', 'Status')} value={record.status} />
      <Field label={pick('الفوترة التالية', 'Next billing')} value={fmt(record.nextBillingAt)} />
    </div>
    {(record.parents || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/parents/${row.id}`}>{row.name}</Link></strong><small>{row.phone}</small></div></div>)}
    {(record.invoices || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.number}</strong><small>{row.total} · {row.status}</small></div></div>)}
    {(record.payments || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong>{row.reference}</strong><small>{row.amount} · {row.status}</small></div></div>)}
    {record.student?.id && <Link className="btn btn-secondary" href={`/ADMIN/students/${record.student.id}`}>{pick('ملف الطالب', 'Student file')}</Link>}
  </section>;
}

function PackageRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-grid">
      <Field label={pick('الرمز', 'Code')} value={record.code} />
      <Field label={pick('السعر', 'Price')} value={`${record.price} ${record.currency}`} />
      <Field label={pick('الدورة', 'Cycle')} value={record.billingCycle} />
      <Field label={pick('حصص الأسبوع', 'Sessions per week')} value={record.sessionsPerWeek} />
      <Field label={pick('الحالة', 'Status')} value={record.status} />
    </div>
    <p className="muted">{record.description || pick('لا يوجد وصف.', 'No description.')}</p>
    {(record.subscribers || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/subscriptions/${row.id}`}>{row.student}</Link></strong><small>{row.course} · {row.status}</small></div></div>)}
  </section>;
}

function WorkshopRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-grid">
      <Field label={pick('الرمز', 'Code')} value={record.code} />
      <Field label={pick('النوع', 'Kind')} value={record.kind} />
      <Field label={pick('الرسوم', 'Fee')} value={`${record.feeType} · ${record.price}`} />
      <Field label={pick('المستوى', 'Level')} value={record.level} />
      <Field label={pick('السعة', 'Capacity')} value={record.capacity} />
      <Field label={pick('الحالة', 'Status')} value={record.status} />
    </div>
    <p className="muted">{record.description || '—'}</p>
    {(record.students || []).map((row: any) => <div className="list-row" key={row.id}><div className="list-copy"><strong><Link href={`/ADMIN/students/${row.id}`}>{row.name}</Link></strong><small>{row.status} · {row.outcome} · {row.score || '—'}</small></div></div>)}
  </section>;
}

function EvaluationRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-grid">
      <Field label={pick('الطالب', 'Student')} value={record.student?.name} />
      <Field label={pick('المدرس', 'Teacher')} value={record.teacher?.name} />
      <Field label={pick('النوع', 'Type')} value={record.type} />
      <Field label={pick('الدرجة', 'Score')} value={`${record.score || '—'} / ${record.maxScore}`} />
      <Field label={pick('التقدير', 'Grade')} value={record.grade} />
      <Field label={pick('التاريخ', 'Date')} value={fmt(record.at)} />
    </div>
    <p className="muted">{pick('نقاط القوة', 'Strengths')}: {record.strengths || '—'}</p>
    <p className="muted">{pick('ما يحتاج تحسيناً', 'Needs improvement')}: {record.improvement || '—'}</p>
    {record.student?.id && <Link className="btn btn-secondary" href={`/ADMIN/students/${record.student.id}`}>{pick('ملف الطالب', 'Student file')}</Link>}
  </section>;
}

function AdmissionRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-grid">
      <Field label={pick('رقم الطلب', 'Request number')} value={record.requestNumber} />
      <Field label={pick('الطالب', 'Student')} value={record.studentName} />
      <Field label={pick('ولي الأمر', 'Guardian')} value={record.guardianName} />
      <Field label={pick('هاتف ولي الأمر', 'Guardian phone')} value={record.guardianPhone} />
      <Field label={pick('البريد', 'Email')} value={record.guardianEmail} />
      <Field label={pick('الفئة العمرية', 'Age band')} value={record.ageBand} />
      <Field label={pick('البرنامج', 'Programme')} value={record.program} />
      <Field label={pick('المستوى المطلوب', 'Desired level')} value={record.desiredLevel} />
      <Field label={pick('الكورس المطلوب', 'Requested course')} value={record.requestedCourse} />
      <Field label={pick('الحالة', 'Status')} value={record.status} />
      <Field label={pick('تاريخ التقديم', 'Submitted')} value={fmt(record.submittedAt)} />
      <Field label={pick('المراجع', 'Reviewer')} value={record.reviewedBy} />
    </div>
    <p className="muted">{record.notes || pick('لا توجد ملاحظات.', 'No notes.')}</p>
    <p className="muted">{record.reviewNotes || ''}</p>
  </section>;
}

function WebsiteRecord({ record }: { record: any }) {
  const { pick } = useLocale();
  return <section className="panel">
    <div className="record-grid">
      <Field label={pick('المعرّف', 'Slug')} value={record.slug} />
      <Field label={pick('الحالة', 'Status')} value={record.status} />
      <Field label={pick('العنوان عربي', 'Arabic title')} value={record.titleAr} />
      <Field label={pick('العنوان إنجليزي', 'English title')} value={record.titleEn} />
    </div>
    <p className="muted">{record.bodyAr}</p>
    <p className="muted">{record.bodyEn}</p>
  </section>;
}

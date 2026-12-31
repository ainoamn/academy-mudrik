'use client';

import { useState } from 'react';
import { DashboardShell } from './dashboard-shell';
import { BookOpen, Plus, Layers3 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useLiveQuery } from '@/lib/use-live-query';
import { useLocale } from './locale-provider';

export function AcademicCatalogAdmin() {
  const { pick } = useLocale();
  const [tab, setTab] = useState<'levels' | 'courses'>('levels');
  const levelQuery = useLiveQuery<{ levels: { id: string; code: string; name: string; status: string; requiresAssessment: boolean }[] }>('/api/levels');
  const courseQuery = useLiveQuery<{ courses: { id: string; code: string; title: string; feeType: string; price: string; status: string }[] }>('/api/courses');
  const levels = levelQuery.data?.levels || [];
  const courses = (courseQuery.data?.courses || []).map((c) => ({ ...c, price: String(c.price) }));
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('0.000');
  const [feeType, setFeeType] = useState('FREE');
  const [notice, setNotice] = useState('');
  async function load() { await Promise.all([levelQuery.load(), courseQuery.load()]); }

  async function addLevel() {
    if (!newName.trim()) return;
    await api('/api/levels', { method: 'POST', body: JSON.stringify({ name: newName.trim() }) });
    setNewName('');
    setNotice(pick('تم حفظ المستوى في قاعدة البيانات.', 'Level saved to the database.'));
    await load();
  }
  async function addCourse() {
    if (!newName.trim()) return;
    await api('/api/courses', { method: 'POST', body: JSON.stringify({ title: newName.trim(), feeType, price: newPrice }) });
    setNewName('');
    setNotice(pick('تم حفظ الكورس في قاعدة البيانات.', 'Course saved to the database.'));
    await load();
  }

  return <DashboardShell role="admin" activePath="/admin/academic" title={pick('إدارة المستويات والكورسات', 'Manage levels and courses')} subtitle={pick('إنشاء المستويات والمناهج والكورسات وتحديد المجاني والمدفوع ومتطلبات الاجتياز.', 'Create levels, curricula, and courses, and set free or paid status and passing requirements.')} userName={pick('مدير الأكاديمية', 'Academy admin')}>
    <section className="panel"><div className="catalog-admin-tabs"><button className={tab === 'levels' ? 'active' : ''} onClick={() => setTab('levels')}><Layers3 size={15} /> {pick('المستويات', 'Levels')} ({levels.length})</button><button className={tab === 'courses' ? 'active' : ''} onClick={() => setTab('courses')}><BookOpen size={15} /> {pick('الكورسات', 'Courses')} ({courses.length})</button></div>
      {tab === 'levels' ? <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الرمز', 'Code')}</th><th>{pick('اسم المستوى', 'Level name')}</th><th>{pick('التقييم مطلوب', 'Assessment required')}</th><th>{pick('الحالة', 'Status')}</th></tr></thead><tbody>{levels.map((l) => <tr key={l.id}><td>{l.code}</td><td>{l.name}</td><td>{l.requiresAssessment ? pick('نعم', 'Yes') : pick('لا', 'No')}</td><td>{l.status}</td></tr>)}</tbody></table></div>
        : <div className="table-wrap"><table className="data-table"><thead><tr><th>{pick('الرمز', 'Code')}</th><th>{pick('اسم الكورس', 'Course name')}</th><th>{pick('نوع الرسوم', 'Fee type')}</th><th>{pick('السعر', 'Price')}</th><th>{pick('الحالة', 'Status')}</th></tr></thead><tbody>{courses.map((c) => <tr key={c.id}><td>{c.code}</td><td>{c.title}</td><td>{c.feeType}</td><td>{c.price}</td><td>{c.status}</td></tr>)}</tbody></table></div>}
      <div className="catalog-admin-add"><label className="form-field"><span>{tab === 'levels' ? pick('اسم المستوى الجديد', 'New level name') : pick('اسم الكورس الجديد', 'New course name')}</span><input value={newName} onChange={(e) => setNewName(e.target.value)} /></label>{tab === 'courses' && <><label className="form-field"><span>{pick('نوع الكورس', 'Course type')}</span><select value={feeType} onChange={(e) => setFeeType(e.target.value)}><option value="FREE">{pick('مجاني', 'Free')}</option><option value="PAID">{pick('مدفوع', 'Paid')}</option><option value="SCHOLARSHIP">{pick('منحة', 'Scholarship')}</option></select></label>{feeType === 'PAID' && <label className="form-field"><span>{pick('السعر', 'Price')}</span><input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} /></label>}</>}<button className="btn btn-primary" onClick={tab === 'levels' ? addLevel : addCourse}><Plus size={14} /> {pick('إضافة', 'Add')}</button></div>
      {notice && <div className="form-message">{notice}</div>}
    </section>
  </DashboardShell>;
}

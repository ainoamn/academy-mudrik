export function attendanceLabel(status: string, en: boolean) {
  const map = en
    ? { PRESENT: 'Present', ABSENT: 'Absent', LATE: 'Late', EXCUSED: 'Excused' }
    : { PRESENT: 'حاضر', ABSENT: 'غائب', LATE: 'متأخر', EXCUSED: 'بعذر' };
  return (map as Record<string, string>)[status] || status;
}

export function homeworkLabel(status: string, en: boolean) {
  const map = en
    ? { ASSIGNED: 'Awaiting submission', SUBMITTED: 'Submitted', REVIEWED: 'Reviewed', LATE: 'Late' }
    : { ASSIGNED: 'بانتظار التسليم', SUBMITTED: 'مُسلَّم', REVIEWED: 'مراجع', LATE: 'متأخر' };
  return (map as Record<string, string>)[status] || status;
}

export function academicStatusLabel(status: string, en: boolean) {
  if (status === 'ACTIVE') return en ? 'Active' : 'منتظم';
  if (status === 'EXCLUDED') return en ? 'Excluded' : 'مستبعد';
  return en ? 'Needs follow-up' : 'عليه متابعة';
}

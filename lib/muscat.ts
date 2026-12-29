const TIME_ZONE = 'Asia/Muscat';

export const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function muscatDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function muscatDate(date = new Date()) {
  return new Date(`${muscatDateKey(date)}T00:00:00.000Z`);
}

export function addDaysKey(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function periodLabel(startTime: string) {
  const hour = Number(startTime.split(':')[0] || 0);
  return hour < 12 ? 'ص' : 'م';
}

export function formatSchedule(dayOfWeek: number, startTime: string) {
  return `${WEEKDAYS_AR[dayOfWeek] || 'يوم'} · ${startTime} ${periodLabel(startTime)}`;
}

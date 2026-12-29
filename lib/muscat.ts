const TIME_ZONE = 'Asia/Muscat';

export const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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

export function periodLabel(startTime: string, locale: 'ar' | 'en' = 'ar') {
  const hour = Number(startTime.split(':')[0] || 0);
  if (locale === 'en') return hour < 12 ? 'AM' : 'PM';
  return hour < 12 ? 'ص' : 'م';
}

export function formatSchedule(dayOfWeek: number, startTime: string, locale: 'ar' | 'en' = 'ar') {
  const days = locale === 'en' ? WEEKDAYS_EN : WEEKDAYS_AR;
  const fallback = locale === 'en' ? 'Day' : 'يوم';
  return `${days[dayOfWeek] || fallback} · ${startTime} ${periodLabel(startTime, locale)}`;
}

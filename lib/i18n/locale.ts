export type Locale = 'ar' | 'en';
export const LOCALE_COOKIE = 'az_locale';

export function parseLocale(value?: string | null): Locale {
  return value === 'en' ? 'en' : 'ar';
}

export function localeDir(locale: Locale) {
  return locale === 'en' ? 'ltr' : 'rtl';
}

'use client';

import { LOCALE_COOKIE } from '@/lib/i18n/locale';
import { useLocale } from './locale-provider';

export function LanguageSwitcher() {
  const { locale, t } = useLocale();
  return (
    <button
      className="btn btn-secondary lang-switch"
      type="button"
      onClick={() => {
        const next = locale === 'ar' ? 'en' : 'ar';
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        window.location.reload();
      }}
    >
      {t('language')}
    </button>
  );
}

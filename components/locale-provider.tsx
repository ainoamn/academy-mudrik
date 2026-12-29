'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { parseLocale, type Locale } from '@/lib/i18n/locale';
import { translate, type MessageKey } from '@/lib/i18n/messages';

const LocaleContext = createContext<{ locale: Locale; t: (key: MessageKey) => string; pick: (ar: string, en: string) => string }>({
  locale: 'ar',
  t: (key) => translate('ar', key),
  pick: (ar) => ar,
});

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => {
    const current = parseLocale(locale);
    return {
      locale: current,
      t: (key: MessageKey) => translate(current, key),
      pick: (ar: string, en: string) => (current === 'en' ? en : ar),
    };
  }, [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

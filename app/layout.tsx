import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { BhdAccountIsolation } from '@/components/bhd/BhdAccountIsolation';
import { LocaleProvider } from '@/components/locale-provider';
import { AssistantWidget } from '@/components/assistant-widget';
import { LiveProvider } from '@/components/live-provider';
import { localeDir } from '@/lib/i18n/locale';
import { getRequestLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/messages';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: translate(locale, 'academyFull'),
    description: locale === 'en'
      ? 'An Omani platform for teaching the Quran, managing circles, and following the student learning journey.'
      : 'منصة عُمانية متكاملة لتعليم القرآن الكريم وإدارة الحلقات ومتابعة رحلة الطالب التعليمية.',
    applicationName: translate(locale, 'academy'),
    icons: { icon: '/brand/app-icon.png?v=madrak', apple: '/brand/app-icon.png?v=madrak' },
    keywords: locale === 'en'
      ? ['Madrak Academy', 'Quran', 'memorisation', 'Oman', 'circles']
      : ['أكاديمية مدرك', 'القرآن الكريم', 'تحفيظ القرآن', 'سلطنة عُمان', 'الحلقات القرآنية'],
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getRequestLocale();
  return (
    <html lang={locale} dir={localeDir(locale)}>
      <head>
        <link rel="stylesheet" href="https://id.bhd-om.com/bhd-launcher.css" />
      </head>
      <body>
        <LocaleProvider locale={locale}>
          <LiveProvider>
            <BhdAccountIsolation />
            {children}
            <AssistantWidget />
          </LiveProvider>
        </LocaleProvider>
        <Script src="https://id.bhd-om.com/bhd-identity.js" strategy="afterInteractive" />
        <Script src="https://id.bhd-om.com/bhd-launcher.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

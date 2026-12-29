import type { Metadata } from 'next';
import Script from 'next/script';
import { BhdAccountIsolation } from '@/components/bhd/BhdAccountIsolation';
import './globals.css';

export const metadata: Metadata = {
  title: 'أكاديمية مدرك | للقرآن الكريم وعلومه',
  description: 'منصة عُمانية متكاملة لتعليم القرآن الكريم وإدارة الحلقات ومتابعة رحلة الطالب التعليمية.',
  applicationName: 'أكاديمية مدرك',
  keywords: ['أكاديمية مدرك', 'القرآن الكريم', 'تحفيظ القرآن', 'سلطنة عُمان', 'الحلقات القرآنية'],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="stylesheet" href="https://id.bhd-om.com/bhd-launcher.css" />
      </head>
      <body>
        <BhdAccountIsolation />
        {children}
        <Script src="https://id.bhd-om.com/bhd-identity.js" strategy="afterInteractive" />
        <Script src="https://id.bhd-om.com/bhd-launcher.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

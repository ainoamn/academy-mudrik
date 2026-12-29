import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'أكاديمية ظ | للقرآن الكريم وعلومه',
  description: 'منصة عُمانية متكاملة لتعليم القرآن الكريم وإدارة الحلقات ومتابعة رحلة الطالب التعليمية.',
  applicationName: 'أكاديمية ظ',
  keywords: ['أكاديمية ظ', 'القرآن الكريم', 'تحفيظ القرآن', 'سلطنة عُمان', 'الحلقات القرآنية'],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}

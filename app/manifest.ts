import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'أكاديمية مدرك',
    short_name: 'أكاديمية مدرك',
    description: 'منصة عُمانية لتعليم القرآن الكريم ومتابعة الحلقات والورد اليومي.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f7f2',
    theme_color: '#174d43',
    lang: 'ar',
    dir: 'rtl',
    icons: [
      { src: '/brand/app-icon.png?v=mudrik', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
    ],
  };
}

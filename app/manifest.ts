import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'أكاديمية مدرك',
    short_name: 'أكاديمية مدرك',
    description: 'منصة عُمانية لتعليم القرآن الكريم ومتابعة الحلقات والورد اليومي.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fbfaf7',
    theme_color: '#092d24',
    lang: 'ar',
    dir: 'rtl',
    icons: [
      { src: '/brand/app-icon.png?v=madrak', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}

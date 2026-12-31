'use client';

import Link from 'next/link';
import { useLocale } from './locale-provider';

export function Brand({ light = false }: { light?: boolean }) {
  const { t } = useLocale();
  const src = light
    ? '/brand/logo-lockup-reverse.png?v=lockup'
    : '/brand/logo-lockup.png?v=lockup';
  return (
    <Link href="/" className={`brand${light ? ' brand-light' : ''}`} aria-label={t('homeAria')}>
      <img
        className="brand-lockup"
        src={src}
        alt="أكاديمية مدرك | Madrak Academy"
        width={867}
        height={234}
      />
    </Link>
  );
}

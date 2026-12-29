'use client';

import Link from 'next/link';
import { useLocale } from './locale-provider';
import { LogoMark } from './logo-mark';

export function Brand({ light = false }: { light?: boolean }) {
  const { t } = useLocale();
  return (
    <Link href="/" className="brand" aria-label={t('homeAria')}>
      <span className="brand-mark"><LogoMark title={t('academy')} /></span>
      <span className="brand-copy">
        <strong style={light ? { color: '#fff' } : undefined}>{t('academy')}</strong>
        <small>{t('tagline')}</small>
      </span>
    </Link>
  );
}

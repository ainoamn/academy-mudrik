import Link from 'next/link';

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="أكاديمية ظ - الصفحة الرئيسية">
      <span className="brand-mark"><span>ظ</span></span>
      <span className="brand-copy">
        <strong style={light ? { color: '#fff' } : undefined}>أكاديمية ظ</strong>
        <small>للقرآن الكريم وعلومه</small>
      </span>
    </Link>
  );
}

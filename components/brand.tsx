import Link from 'next/link';

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="أكاديمية مدرك - الصفحة الرئيسية">
      <span className="brand-mark"><span>م</span></span>
      <span className="brand-copy">
        <strong style={light ? { color: '#fff' } : undefined}>أكاديمية مدرك</strong>
        <small>للقرآن الكريم وعلومه</small>
      </span>
    </Link>
  );
}

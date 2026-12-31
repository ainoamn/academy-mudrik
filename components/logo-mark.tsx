export function LogoMark({
  variant = 'color',
  title = 'أكاديمية مدرك',
}: {
  variant?: 'color' | 'light';
  title?: string;
}) {
  const src = variant === 'light'
    ? '/brand/logo-mark-light.png?v=madrak'
    : '/brand/logo-mark.png?v=madrak';
  return <img src={src} alt={title} width={128} height={128} />;
}

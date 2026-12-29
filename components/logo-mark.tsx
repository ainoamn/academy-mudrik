export function LogoMark({
  title = 'أكاديمية مدرك',
}: {
  variant?: 'color' | 'light';
  title?: string;
}) {
  return <img src="/brand/app-icon.png?v=mudrik" alt={title} width={128} height={128} />;
}

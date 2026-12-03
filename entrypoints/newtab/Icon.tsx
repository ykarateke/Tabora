import { ICONS, type IconName } from '../../src/icons';

// Tek tip ikon: renk `currentColor`, metin rengini alır. Anlamı düğmenin aria-label'ı taşır.
export function Icon({ name, size = 16, class: cls }: { name: IconName; size?: number; class?: string }) {
  const ic = ICONS[name];
  return (
    <svg
      class={cls ? `ico-svg ${cls}` : 'ico-svg'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={ic.filled ? 'currentColor' : 'none'}
      stroke={ic.filled ? 'none' : 'currentColor'}
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ic.inner }}
    />
  );
}

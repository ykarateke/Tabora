// Mürekkep dağ manzarası: deterministik (sabit tohum), saate göre güneş/ay konumu.
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function ridge(seed: number, base: number, amp: number, step: number) {
  const r = rng(seed);
  let x = 0;
  let d = `M0,900 L0,${base}`;
  while (x < 1700) {
    x += step * (0.5 + r() * 0.5);
    d += ` L${x},${base - r() * amp}`;
    x += step * (0.4 + r() * 0.4);
    d += ` L${x},${base - r() * amp * 0.25}`;
  }
  return `${d} L1700,900 Z`;
}

const FAR = ridge(7, 560, 220, 230);
const MID = ridge(3, 660, 170, 190);
const NEAR = ridge(11, 770, 140, 150);

export function Scene({ hour }: { hour: number }) {
  const night = hour < 6 || hour >= 18;
  const t = ((night ? (hour + 6) % 24 : hour - 6) % 12) / 12;
  const cx = 192 + 1216 * t;
  const cy = 666 - 234 * Math.sin(Math.PI * t);
  const body = night ? 'var(--moon)' : 'var(--sun)';

  return (
    <svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <filter id="b30" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="30" /></filter>
        <filter id="b6"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="b2"><feGaussianBlur stdDeviation="2" /></filter>
        <filter id="b14"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--haze)" stop-opacity="0" />
          <stop offset=".5" stop-color="var(--haze)" stop-opacity=".8" />
          <stop offset="1" stop-color="var(--haze)" stop-opacity="0" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="var(--paper)" />
      <circle cx={cx} cy={cy} r="150" fill={body} opacity=".28" filter="url(#b30)" />
      <circle cx={cx} cy={cy} r="62" fill={body} filter="url(#b2)" />
      <path d={FAR} fill="var(--land)" opacity=".14" filter="url(#b6)" />
      <rect y="560" width="1600" height="120" fill="url(#mist)" filter="url(#b14)" />
      <path d={MID} fill="var(--land)" opacity=".26" filter="url(#b6)" />
      <rect y="660" width="1600" height="110" fill="url(#mist)" filter="url(#b14)" />
      <path d={NEAR} fill="var(--land)" opacity=".5" filter="url(#b2)" />
      <rect width="1600" height="900" filter="url(#grain)" opacity=".1" style="mix-blend-mode:multiply" />
    </svg>
  );
}

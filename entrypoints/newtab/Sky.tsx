import { useEffect, useRef, useState } from 'preact/hooks';
import { paletteById } from '../../src/palettes';
import { currentHour } from '../../src/time';
import { skyHour, type ThemePref } from '../../src/settings';
import { Scene } from './Scene';
import type { SkyHandle } from './sky-gl';

interface Props { hour: number; palette: string; theme: ThemePref; animated: boolean }

// SVG sahne anında boyanır; Three.js ayrı parça olarak yüklenince üstüne yumuşakça biner.
// animated=false: Three.js hiç yüklenmez, düz gradyan. WebGL açılamazsa SVG sahne kalır.
export function Sky({ hour, palette, theme, animated }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<SkyHandle | null>(null);
  const live = useRef({ palette, theme });
  live.current = { palette, theme };
  const [ready, setReady] = useState(false);
  const [svgGone, setSvgGone] = useState(false);

  useEffect(() => {
    if (!animated) return;
    let dead = false;
    let timer = 0;
    setReady(false);
    setSvgGone(false);
    import('./sky-gl')
      .then((m) => {
        if (dead || !ref.current) return;
        handle.current = m.startSky(ref.current, () => skyHour(live.current.theme, currentHour()), paletteById(live.current.palette));
        setReady(true);
        timer = window.setTimeout(() => setSvgGone(true), 800);
      })
      .catch(() => {});
    return () => {
      dead = true;
      clearTimeout(timer);
      handle.current?.stop();
      handle.current = null;
    };
  }, [animated]);

  useEffect(() => {
    handle.current?.setPalette(paletteById(palette));
  }, [palette]);
  useEffect(() => {
    handle.current?.redraw();
  }, [theme]);

  if (!animated) return <div class="scene flat" aria-hidden="true" />;
  return (
    <>
      {!svgGone && <Scene hour={skyHour(theme, hour)} />}
      <canvas ref={ref} class={ready ? 'scene gl on' : 'scene gl'} aria-hidden="true" />
    </>
  );
}

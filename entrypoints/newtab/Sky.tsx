import { useEffect, useRef, useState } from 'preact/hooks';
import { paletteById, skyGradient } from '../../src/palettes';
import { currentHour } from '../../src/time';
import { skyHour, type ThemePref } from '../../src/settings';
import { Scene } from './Scene';
import type { SkyHandle } from './sky-gl';
import { loadSky } from './sky-load';

interface Props { hour: number; palette: string; theme: ThemePref; animated: boolean }

// Açılışta o saat ve palet için gökyüzü rengi hemen boyanır; Three.js hazır olunca üstüne yumuşakça biner
// (yanlış bir çizim görünmez). animated=false: Three.js hiç yüklenmez, düz gradyan.
// WebGL açılamazsa (yedek olarak) SVG manzara gösterilir.
export function Sky({ hour, palette, theme, animated }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<SkyHandle | null>(null);
  const live = useRef({ palette, theme });
  live.current = { palette, theme };
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!animated) return;
    let dead = false;
    setReady(false);
    setFailed(false);
    loadSky()
      .then((m) => {
        if (dead || !ref.current) return;
        try {
          handle.current = m.startSky(ref.current, () => skyHour(live.current.theme, currentHour()), paletteById(live.current.palette));
          setReady(true);
        } catch {
          setFailed(true);
        }
      })
      .catch(() => !dead && setFailed(true));
    return () => {
      dead = true;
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
  if (failed) return <Scene hour={skyHour(theme, hour)} />;
  return (
    <>
      <div class="scene" style={{ background: skyGradient(paletteById(palette), skyHour(theme, hour)) }} aria-hidden="true" />
      <canvas ref={ref} class={ready ? 'scene gl on' : 'scene gl'} aria-hidden="true" />
    </>
  );
}

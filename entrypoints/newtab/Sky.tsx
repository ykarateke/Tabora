import { useEffect, useRef, useState } from 'preact/hooks';
import { currentHour } from '../../src/time';
import { Scene } from './Scene';

// SVG sahne anında boyanır; Three.js ayrı parça olarak yüklenince üstüne yumuşakça biner.
// WebGL açılamazsa SVG sahne kalır.
export function Sky({ hour }: { hour: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [svgGone, setSvgGone] = useState(false);

  useEffect(() => {
    let stop = () => {};
    let dead = false;
    import('./sky-gl')
      .then((m) => {
        if (dead || !ref.current) return;
        stop = m.startSky(ref.current, currentHour);
        setReady(true);
        setTimeout(() => setSvgGone(true), 800);
      })
      .catch(() => {});
    return () => {
      dead = true;
      stop();
    };
  }, []);

  return (
    <>
      {!svgGone && <Scene hour={hour} />}
      <canvas ref={ref} class={ready ? 'scene gl on' : 'scene gl'} aria-hidden="true" />
    </>
  );
}

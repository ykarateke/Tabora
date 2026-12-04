import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { colsFor, colWFor, GAP } from '../../src/grid';

const COARSE_W = 290; // otomatik (masonry) düzenin kaba sütun genişliği

// Izgara ölçüleri. 'cell': parsel ızgarası (ince hücreler, ~86 px; sütun sayısı en yakın tam sayıya yuvarlanır, genişlik esner).
// 'col': otomatik düzenin kaba sütunları (~290 px). Üst çubuk ızgarayla hizalansın diye genişlik `--gw` olarak main'e yazılır.
export function useGridMetrics(mode: 'cell' | 'col' = 'cell') {
  const wrap = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(1200);

  // Boyamadan önce ölç: varsayılan 1200 px ile çizilip sonra kaymasın.
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => setAvail(wrap.current!.clientWidth));
    ro.observe(wrap.current!);
    setAvail(wrap.current!.clientWidth);
    return () => ro.disconnect();
  }, []);

  const cols = mode === 'cell' ? colsFor(avail) : Math.max(1, Math.round((avail + GAP) / (COARSE_W + GAP)));
  const colW = colWFor(avail, cols);
  const width = cols * colW + (cols - 1) * GAP;

  useEffect(() => {
    document.querySelector('main')?.style.setProperty('--gw', `${width}px`);
  }, [width]);

  return { wrap, cols, colW, width };
}

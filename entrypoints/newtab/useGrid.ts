import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COL_W, GAP } from '../../src/layout';

// Sabit genişlikli sütunlar: kullanılabilir genişliğe sığan sütun sayısı kadar; ızgara ortalanır.
// Üst çubuk ızgarayla aynı genişlikte hizalansın diye genişlik `--gw` olarak main'e yazılır.
export function useGridMetrics() {
  const wrap = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(1200);

  // Boyamadan önce ölç: varsayılan 1200 px ile çizilip sonra kaymasın.
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => setAvail(wrap.current!.clientWidth));
    ro.observe(wrap.current!);
    setAvail(wrap.current!.clientWidth);
    return () => ro.disconnect();
  }, []);

  const colW = Math.min(COL_W, avail);
  const cols = Math.max(1, Math.floor((avail + GAP) / (colW + GAP)));
  const width = cols * colW + (cols - 1) * GAP;

  useEffect(() => {
    document.querySelector('main')?.style.setProperty('--gw', `${width}px`);
  }, [width]);

  return { wrap, cols, colW, width };
}

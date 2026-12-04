import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COL_W, GAP, setColW } from '../../src/layout';

// Esnek genişlikli sütunlar (COL_W civarı): ızgara tüm kullanılabilir genişliği doldurur.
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

  // Sütun sayısı en yakın tam sayıya yuvarlanır, sütun genişliği boşluğu doldurmak için esner (yaklaşık 290 px):
  // kenarlarda boş şerit kalmaz, kartlar tüm genişliğe bırakılabilir.
  const cols = Math.max(1, Math.round((avail + GAP) / (COL_W + GAP)));
  const colW = Math.floor((avail - (cols - 1) * GAP) / cols);
  setColW(colW);
  const width = cols * colW + (cols - 1) * GAP;

  useEffect(() => {
    document.querySelector('main')?.style.setProperty('--gw', `${width}px`);
  }, [width]);

  return { wrap, cols, colW, width };
}

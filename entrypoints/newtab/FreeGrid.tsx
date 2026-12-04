import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { dragging, endDrag, grab } from '../../src/dnd';
import { autoPlace, bottomOf, GAP, hasPos, resolve, minWidth, snapPos, spanOf, spanPx, widthOf, type Placed } from '../../src/layout';
import { useGridMetrics } from './useGrid';
import type { Item } from '../../src/types';

const FOOTER_H = 90;

interface Props {
  items: Item[];
  render: (item: Item) => ComponentChildren;
  onPlace: (id: string, col: number, y: number, ox: number) => void;
  onResize: (id: string, patch: { span?: number; w?: number }) => void;
  onAssign: (items: Item[]) => void; // konumu olmayan öğelere otomatik konum verildi
  footer?: ComponentChildren;
}

// Serbest düzen: öğeler sütun + y konumuna mutlak yerleşir; kart boş bir yere de bırakılabilir, çakışma alta itilir.
export function FreeGrid({ items, render, onPlace, onResize, onAssign, footer }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [ghost, setGhost] = useState<(Placed & { col: number; y: number; px: number; ox: number }) | null>(null);
  const [live2, setLive2] = useState<{ id: string; w: number } | null>(null); // sürüklenen genişlik
  const [lastDropped, setLastDropped] = useState<string | undefined>();

  const { wrap, cols, colW, width } = useGridMetrics();
  // Açılıştaki ilk ölçüm/yerleşim kayması animasyonlanmasın; geçiş yalnızca yerleşim oturduktan sonra.
  const [live, setLive] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLive(true), 500); return () => clearTimeout(t); }, []);

  const key = items.map((i) => i.id).join(',');
  useEffect(() => {
    const ro = new ResizeObserver((entries) =>
      setHeights((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.id!;
          const h = Math.round(e.target.getBoundingClientRect().height);
          if (next[id] !== h) { next[id] = h; changed = true; }
        }
        return changed ? next : prev;
      }),
    );
    el.current!.querySelectorAll<HTMLElement>('.fcell-in').forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [key]);

  // Konumsuz öğeler: yüksekliği ölçüldükten sonra en kısa sütuna yerleştirilir ve kaydedilir.
  const missing = items.filter((i) => !hasPos(i));
  useEffect(() => {
    if (missing.length && missing.every((i) => heights[i.id] !== undefined)) onAssign(autoPlace(items, heights, cols));
  }, [missing.length, missing.map((m) => m.id).join(','), Object.keys(heights).length, cols]);

  const shown = useMemo(() => (live2 ? items.map((i) => (i.id === live2.id ? { ...i, w: live2.w } : i)) : items), [items, live2]);
  const placed = useMemo(() => resolve(shown, heights, cols, live2?.id ?? lastDropped), [shown, heights, cols, lastDropped, live2]);
  const bottom = bottomOf(placed);
  const footerY = bottom + (bottom ? GAP : 0);
  const height = footerY + FOOTER_H + 240;

  // Sağ kenar tutamacı: sürüklerken sütun sayısı canlı değişir, bırakınca kaydedilir.
  const startResize = (e: PointerEvent, it: Item, col: number) => {
    e.preventDefault();
    e.stopPropagation();
    const h = e.currentTarget as HTMLElement;
    h.setPointerCapture(e.pointerId);
    const left = (h.parentElement as HTMLElement).getBoundingClientRect().left;
    document.body.classList.add('resizing');
    const ox = it.ox ?? 0;
    const min = minWidth(it), max = width - (col * (colW + GAP) + ox);
    // Sütun katlarına yakınsa yapışır (düzen hizalı kalsın); aksi halde serbest piksel genişliği.
    const widthAt = (x: number) => {
      const w = Math.max(min, Math.min(max, Math.round(x - left)));
      if (ox === 0) for (let n = 1; n <= cols - col; n++) if (Math.abs(w - spanPx(n, colW)) <= 10) return spanPx(n, colW);
      return w;
    };
    let cur = widthOf(it, colW, cols);
    const move = (ev: PointerEvent) => { cur = widthAt(ev.clientX); setLive2({ id: it.id, w: cur }); };
    const up = () => {
      h.removeEventListener('pointermove', move);
      h.removeEventListener('pointerup', up);
      h.removeEventListener('pointercancel', up);
      document.body.classList.remove('resizing');
      setLive2(null);
      if (cur === widthOf(it, colW, cols)) return;
      const n = [1, 2, 3, 4, 5, 6, 7, 8].find((k) => spanPx(k, colW) === cur);
      onResize(it.id, n ? { span: n, w: undefined } : { w: cur, span: undefined });
    };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  };

  const itemDrag = (e: DragEvent) => dragging()?.t === 'item' && (e.preventDefault(), true);
  const target = (e: DragEvent) => {
    const p = dragging();
    const it = p?.t === 'item' ? items.find((x) => x.id === p.id) : undefined;
    if (!it) return null;
    const r = el.current!.getBoundingClientRect();
    const px = widthOf(it, colW, cols);
    const pos = snapPos(e.clientX - r.left, e.clientY - r.top, grab(), colW, cols, spanOf(it, cols), it.w !== undefined ? px : undefined);
    const span = spanOf({ ...it, ox: pos.ox }, cols);
    return { it, span, px, ...pos, h: heights[it.id] ?? 200 };
  };

  return (
    <div class="free-wrap" ref={wrap}>
    <div
      class={live ? 'free live' : 'free'}
      ref={el}
      style={{ width: `${width}px`, height: `${height}px` }}
      onDragOver={(e) => {
        if (!itemDrag(e)) return;
        const t = target(e);
        if (t) setGhost({ col: t.col, y: t.y, span: t.span, px: t.px, ox: t.ox, h: t.h });
      }}
      onDrop={(e) => {
        const t = target(e);
        if (!t) return;
        e.preventDefault();
        setLastDropped(t.it.id);
        onPlace(t.it.id, t.col, t.y, t.ox);
        setGhost(null);
        endDrag();
      }}
      onDragLeave={(e) => !el.current?.contains(e.relatedTarget as Node) && setGhost(null)}
    >
      {shown.map((it) => {
        const p = placed[it.id];
        const span = spanOf(it, cols);
        // Preact 11 sayılara otomatik px eklemez: birimler açıkça yazılır.
        const w = `${widthOf(it, colW, cols)}px`;
        const style = p
          ? { left: `${Math.max(0, Math.min(p.col * (colW + GAP) + (it.ox ?? 0), width - widthOf(it, colW, cols)))}px`, top: `${p.y}px`, width: w }
          : { left: '0px', top: '0px', width: w, visibility: 'hidden' as const };
        return (
          <div key={it.id} class="fcell" style={style}>
            <div class="fcell-in" data-id={it.id}>{render(it)}</div>
            {p && !it.locked && <div class={live2?.id === it.id ? 'rz on' : 'rz'} role="separator" aria-orientation="vertical" aria-label="Kart genişliği" draggable={false} onPointerDown={(e) => startResize(e, it, p.col)} />}
          </div>
        );
      })}
      {ghost && <div class="ghost" style={{ left: `${ghost.col * (colW + GAP) + ghost.ox}px`, top: `${ghost.y}px`, width: `${ghost.px}px`, height: `${ghost.h}px` }} />}
      {footer && <div class="fcell ffooter" style={{ left: '0px', top: `${footerY}px`, width: `${colW}px` }}>{footer}</div>}
    </div>
    </div>
  );
}

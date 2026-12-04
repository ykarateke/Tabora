import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { dragging, endDrag, grab } from '../../src/dnd';
import { bottomRow, cellToAt, clampSize, complete, findFree, fits, GAP, growTo, minW, MIN_H, needRows, px, reflow, ROW, SIZE_W, type Cell } from '../../src/grid';
import { useGridMetrics } from './useGrid';
import type { At, Item, Size } from '../../src/types';

const FOOTER_H = 90;

// Dışarıdan (kart menüsü, klavye) çağrılan işlemler; hepsi çözülmüş yerleşimi kullanır, hiçbir komşuyu itmez.
export interface GridApi {
  nudge: (id: string, axis: 'x' | 'y', dir: -1 | 1) => void;
  toEdge: (id: string, end: boolean) => void;
  fit: (id: string) => void;
  setSize: (id: string, size: Size) => void;
}

interface Props {
  items: Item[];
  render: (item: Item) => ComponentChildren;
  onPlace: (id: string, at: At) => void;
  onAssign: (items: Item[]) => void; // konumsuz/h'siz öğeler tamamlandı (toplu kayıt)
  apiRef?: { current: GridApi | null };
  footer?: ComponentChildren;
}

// Doğal (içeriğe göre) kart yüksekliği: kartı geçici olarak 'auto' yapıp ölçer.
function naturalHeight(cell: HTMLElement): number | null {
  const card = cell.querySelector<HTMLElement>('article');
  if (!card) return null;
  const body = card.querySelector<HTMLElement>('.links, .w-scroll');
  const top = body?.scrollTop ?? 0;
  const saved = [card.style.height, body?.style.flex ?? '', body?.style.overflow ?? '', body?.style.maxHeight ?? ''] as const;
  card.style.height = 'auto';
  if (body) { body.style.flex = 'none'; body.style.overflow = 'visible'; body.style.maxHeight = 'none'; }
  const h = card.offsetHeight;
  card.style.height = saved[0];
  if (body) { body.style.flex = saved[1]; body.style.overflow = saved[2]; body.style.maxHeight = saved[3]; body.scrollTop = top; }
  return h;
}
// Taşan kartın içerik yüksekliği: DOM'a dokunmadan (kaydırma konumu bozulmasın): kart + taşan miktar.
function overflowHeight(cell: HTMLElement): number | null {
  const card = cell.querySelector<HTMLElement>('article');
  const body = card?.querySelector<HTMLElement>('.links, .w-scroll');
  return card && body ? card.offsetHeight + (body.scrollHeight - body.clientHeight) : null;
}
const overflowing = (cell: HTMLElement) => {
  const body = cell.querySelector<HTMLElement>('.links, .w-scroll');
  return !!body && body.scrollHeight > body.clientHeight + 1;
};

// Parsel ızgarası: kartlar sabit hücrelere oturur. Bırakma/boyutlandırma yalnızca o kartı değiştirir, komşu hiç itilmez.
export function FreeGrid({ items, render, onPlace, onAssign, apiRef, footer }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const { wrap, cols, colW, width } = useGridMetrics('cell');
  const [ghost, setGhost] = useState<Cell | null>(null);
  const [liveSize, setLiveSize] = useState<{ id: string; w: number; h: number } | null>(null);
  const [live, setLive] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLive(true), 500); return () => clearTimeout(t); }, []);

  const cells = useMemo(() => reflow(items, cols), [items, cols]);
  const shown = useMemo(() => (liveSize && cells[liveSize.id] ? { ...cells, [liveSize.id]: { ...cells[liveSize.id]!, w: liveSize.w, h: liveSize.h } } : cells), [cells, liveSize]);
  const others = (id: string) => Object.entries(cells).filter(([k]) => k !== id).map(([, c]) => c);
  const rows = bottomRow(Object.values(shown));
  // Yükseklik yalnızca içerik kadar: gereksiz kaydırma çıkmasın (sürüklerken alt boşluk CSS ile eklenir).
  const height = Math.max(0, px.top(rows) - (rows ? GAP : 0)) + (footer ? FOOTER_H : 0);

  const cellEl = (id: string) => el.current?.querySelector<HTMLElement>(`.fcell[data-id="${id}"]`) ?? null;
  const rowsOf = (id: string) => { const c = cellEl(id); const h = c ? naturalHeight(c) : null; return h === null ? undefined : needRows(h); };

  // 1) Konumsuz ve h'siz kartlar: ölçülüp tamamlanır (tek seferde kaydedilir). 2) İçerik taşan kartlar altı boşsa uzar.
  const timer = useRef(0);
  // Eski render'ın kapanışı yeni veriyi ezmesin: ölçüm her zaman en son items/cells ile çalışır.
  const latest = useRef({ items, cells, cols });
  latest.current = { items, cells, cols };
  const check = () => {
    if (!el.current) return;
    const { items, cells, cols } = latest.current;
    const pending = items.filter((i) => !i.at || i.at.h === undefined);
    if (pending.length) {
      // Tembel widget henüz yüklenmediyse bekle (yer tutucuya göre yerleşip sonra ikinci kez büyümesin); yüklenince DOM değişimi yeniden tetikler.
      if (pending.some((i) => cellEl(i.id)?.querySelector('.w-loading'))) return;
      const need: Record<string, number> = {};
      for (const i of pending) { const r = rowsOf(i.id); if (r !== undefined) need[i.id] = r; }
      if (pending.every((i) => need[i.id] !== undefined)) onAssign(complete(items, cols, need));
      return;
    }
    let changed = false;
    const next = items.map((it) => {
      const cell = cells[it.id], node = cellEl(it.id);
      if (!cell || !node || it.locked || !overflowing(node)) return it;
      const ph = overflowHeight(node);
      const want = ph === null ? undefined : needRows(ph);
      if (want === undefined || want <= cell.h) return it;
      const h = growTo(cell, want, others(it.id), cols);
      if (h <= cell.h) return it;
      changed = true;
      return { ...it, at: { ...cellToAt(cell), h } };
    });
    if (changed) onAssign(next);
  };
  useLayoutEffect(() => { cancelAnimationFrame(timer.current); timer.current = requestAnimationFrame(check); });
  useEffect(() => {
    if (!el.current) return;
    let t = 0;
    const mo = new MutationObserver(() => { clearTimeout(t); t = window.setTimeout(check, 120); });
    mo.observe(el.current, { childList: true, subtree: true });
    return () => { mo.disconnect(); clearTimeout(t); };
  });

  // Yerleşen kart iki kare sonra 'settled' olur: yer animasyonu ve tutamaçlar yalnızca o zaman açılır (yeni kart süzülerek gelmez).
  useLayoutEffect(() => {
    const pend = [...el.current!.querySelectorAll<HTMLElement>('.fcell[data-id]:not(.settled)')].filter((n) => n.style.visibility !== 'hidden');
    if (!pend.length) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => pend.forEach((n) => n.classList.add('settled'))));
    return () => cancelAnimationFrame(id);
  });

  // ---- Dışarıdan çağrılan işlemler ----
  const itemOf = (id: string) => items.find((i) => i.id === id);
  if (apiRef) {
    apiRef.current = {
      nudge: (id, axis, dir) => {
        const it = itemOf(id), cell = cells[id];
        if (!it || !cell || it.locked) return;
        const t = { ...cell, c: cell.c + (axis === 'x' ? dir : 0), r: cell.r + (axis === 'y' ? dir : 0) };
        if (fits(t, others(id), cols)) onPlace(id, cellToAt(t));
      },
      toEdge: (id, end) => {
        const it = itemOf(id), cell = cells[id];
        if (!it || !cell || it.locked) return;
        const o = others(id);
        onPlace(id, cellToAt(end ? { ...cell, c: 0, r: bottomRow(o) } : findFree(cell, o, cols, { c: 0, r: 0 })));
      },
      fit: (id) => {
        const it = itemOf(id), cell = cells[id], want = rowsOf(id);
        if (!it || !cell || want === undefined || it.locked) return;
        const h = want >= cell.h ? growTo(cell, want, others(id), cols) : Math.max(MIN_H, want);
        onPlace(id, cellToAt({ ...cell, h }));
      },
      setSize: (id, size) => {
        const it = itemOf(id), cell = cells[id];
        if (!it || !cell || it.locked) return;
        const c = clampSize(cell, { w: SIZE_W[size], h: cell.h }, others(id), cols, { w: minW(it), h: MIN_H });
        onPlace(id, cellToAt(c));
      },
    };
  }

  // ---- Boyutlandırma: sağ / alt / köşe tutamaçları, hücreye oturur, komşuda durur ----
  const startResize = (e: PointerEvent, it: Item, axis: 'w' | 'h' | 'wh') => {
    const cell = cells[it.id];
    if (!cell) return;
    e.preventDefault();
    e.stopPropagation();
    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);
    const box = el.current!.getBoundingClientRect();
    const o = others(it.id);
    const min = { w: minW(it), h: MIN_H };
    document.body.classList.add('resizing');
    let cur: Cell = cell;
    const move = (ev: PointerEvent) => {
      const x = ev.clientX - box.left, y = ev.clientY - box.top;
      const want = {
        w: axis === 'h' ? cell.w : Math.round((x - px.left(cell.c, colW) + GAP) / (colW + GAP)),
        h: axis === 'w' ? cell.h : Math.round((y - px.top(cell.r) + GAP) / (ROW + GAP)),
      };
      cur = clampSize(cell, { w: Math.max(min.w, want.w), h: Math.max(min.h, want.h) }, o, cols, min);
      setLiveSize({ id: it.id, w: cur.w, h: cur.h });
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      document.body.classList.remove('resizing');
      setLiveSize(null);
      if (cur.w !== cell.w || cur.h !== cell.h) onPlace(it.id, cellToAt(cur));
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };

  // ---- Sürükle-bırak: iniş yeri = hedefe en yakın BOŞ hücre; kimse itilmez ----
  const itemDrag = (e: DragEvent) => dragging()?.t === 'item' && (e.preventDefault(), true);
  const landing = (e: DragEvent): { it: Item; cell: Cell } | null => {
    const p = dragging();
    const it = p?.t === 'item' ? itemOf(p.id) : undefined;
    const cur = it && cells[it.id];
    if (!it || !cur || it.locked) return null;
    const r = el.current!.getBoundingClientRect();
    const g = grab();
    const near = {
      c: Math.max(0, Math.min(cols - cur.w, Math.round((e.clientX - r.left - g.dx) / (colW + GAP)))),
      r: Math.max(0, Math.round((e.clientY - r.top - g.dy) / (ROW + GAP))),
    };
    return { it, cell: findFree({ ...cur, ...near }, others(it.id), cols, near) };
  };

  return (
    <div class="free-wrap" ref={wrap}>
    <div
      class={live ? 'free live' : 'free'}
      ref={el}
      style={{ width: `${width}px`, height: `${height}px`, '--cw': `${colW + GAP}px`, '--rh': `${ROW + GAP}px` }}
      onDragOver={(e) => {
        if (!itemDrag(e)) return;
        const t = landing(e);
        setGhost(t?.cell ?? null);
      }}
      onDrop={(e) => {
        const t = landing(e);
        if (!t) return;
        e.preventDefault();
        onPlace(t.it.id, cellToAt(t.cell));
        setGhost(null);
        endDrag();
      }}
      onDragLeave={(e) => !el.current?.contains(e.relatedTarget as Node) && setGhost(null)}
    >
      {items.map((it) => {
        const cell = shown[it.id];
        // Preact 11 sayılara otomatik px eklemez: birimler açıkça yazılır.
        const style = cell
          ? { left: `${px.left(cell.c, colW)}px`, top: `${px.top(cell.r)}px`, width: `${px.width(cell.w, colW)}px`, height: `${px.height(cell.h)}px` }
          : { left: '0px', top: '0px', width: `${px.width(Math.min(SIZE_W[it.size], cols), colW)}px`, height: `${px.height(8)}px`, visibility: 'hidden' as const };
        return (
          <div key={it.id} class="fcell" data-id={it.id} style={style}>
            <div class="fcell-in">{render(it)}</div>
            {cell && !it.locked && (
              <>
                <div class={liveSize?.id === it.id ? 'rz r on' : 'rz r'} role="separator" aria-orientation="vertical" aria-label="Kart genişliği" draggable={false} onPointerDown={(e) => startResize(e, it, 'w')} />
                <div class={liveSize?.id === it.id ? 'rz b on' : 'rz b'} role="separator" aria-orientation="horizontal" aria-label="Kart yüksekliği" draggable={false} onPointerDown={(e) => startResize(e, it, 'h')} />
                <div class={liveSize?.id === it.id ? 'rz rb on' : 'rz rb'} aria-label="Kartı boyutlandır" draggable={false} onPointerDown={(e) => startResize(e, it, 'wh')} />
              </>
            )}
          </div>
        );
      })}
      {ghost && <div class="ghost" style={{ left: `${px.left(ghost.c, colW)}px`, top: `${px.top(ghost.r)}px`, width: `${px.width(ghost.w, colW)}px`, height: `${px.height(ghost.h)}px` }} />}
      {footer && <div class="fcell ffooter" style={{ left: '0px', top: `${px.top(rows) + (rows ? GAP : 0)}px`, width: `${px.width(Math.min(3, cols), colW)}px` }}>{footer}</div>}
    </div>
    </div>
  );
}

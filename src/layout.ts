// Serbest düzen: saf yerleşim mantığı. Kullanıcının istediği konum (col, y) saklanır; çakışmalar yalnızca
// çizimde aşağı itilir (itilmiş konum kaydedilmez), böylece bir kart küçülünce alttakiler eski yerine döner.
import { SIZE_SPAN } from './model';
import type { Item, Size } from './types';

export const COL_W = 290; // kart genişliği (px)
export const GAP = 16;
export const SNAP = 8; // serbest yerleşimde y 8 px'e oturur
const DEFAULT_H = 200;

export interface Placed { col: number; y: number; span: number; h: number }

// Geçerli (esnek) sütun genişliği: piksel genişliğin kaç sütun yer tuttuğu bununla hesaplanır. useGridMetrics günceller.
let curColW = COL_W;
export const setColW = (w: number) => { curColW = w; };
export const MIN_W = 150, MIN_W_WIDGET = 200;
export const minWidth = (it: Item) => (it.kind === 'widget' ? MIN_W_WIDGET : MIN_W);
// Kartın kapladığı sütun sayısı (yerleşim/çakışma için): piksel genişlikte dar kart da en az 1 sütunluk yer tutar.
export const spanOf = (it: Item, cols: number) =>
  Math.min(it.w !== undefined ? Math.max(1, Math.ceil((it.w + (it.ox ?? 0) + GAP) / (curColW + GAP) - 0.001)) : it.span ?? SIZE_SPAN[it.size], cols);
export const spanPx = (span: number, colW: number) => span * colW + (span - 1) * GAP;
// Çizilen genişlik (px).
export const widthOf = (it: Item, colW: number, cols: number) => (it.w !== undefined ? Math.min(it.w, spanPx(cols, colW)) : spanPx(spanOf(it, cols), colW));
// Menüdeki S/M/L vurgusu: özel genişlikte (span 1–3 dışı) hiçbiri seçili görünmez.
export const sizeOfSpan = (it: Item) => (it.w !== undefined ? undefined : it.span === undefined ? it.size : (({ 1: 'S', 2: 'M', 3: 'L' }) as Record<number, Size | undefined>)[it.span]);
export const hasPos = (it: Item) => it.col !== undefined && it.y !== undefined;

const overlapsCols = (a: Placed, b: Placed) => a.col < b.col + b.span && b.col < a.col + a.span;

// Konumlu öğeleri çakışmasız yerleştirir. Öncelikli öğe (az önce bırakılan) kendi yerinde kalır, diğerleri itilir.
export function resolve(items: Item[], heights: Record<string, number>, cols: number, priorityId?: string): Record<string, Placed> {
  const out: Record<string, Placed> = {};
  const order = items
    .map((it, i) => ({ it, i }))
    .filter(({ it }) => hasPos(it))
    .sort((a, b) => (a.it.id === priorityId ? -1 : b.it.id === priorityId ? 1 : a.it.y! - b.it.y! || a.it.col! - b.it.col! || a.i - b.i));

  const placed: Placed[] = [];
  for (const { it } of order) {
    const span = spanOf(it, cols);
    const r: Placed = { col: Math.max(0, Math.min(it.col!, cols - span)), y: Math.max(0, it.y!), span, h: heights[it.id] ?? DEFAULT_H };
    for (let moved = true; moved; ) {
      moved = false;
      for (const p of placed) {
        if (overlapsCols(r, p) && r.y < p.y + p.h + GAP && r.y + r.h + GAP > p.y) {
          r.y = p.y + p.h + GAP;
          moved = true;
        }
      }
    }
    placed.push(r);
    out[it.id] = r;
  }
  return out;
}

// Konumu olmayan öğeleri (yeni eklenen, sayfa değiştiren, eski veri) en kısa sütunun altına koyar.
export function autoPlace(items: Item[], heights: Record<string, number>, cols: number): Item[] {
  const bottoms = Array<number>(cols).fill(-GAP);
  for (const r of Object.values(resolve(items, heights, cols))) for (let c = r.col; c < r.col + r.span; c++) bottoms[c] = Math.max(bottoms[c]!, r.y + r.h);

  return items.map((it) => {
    if (hasPos(it)) return it;
    const span = spanOf(it, cols);
    let best = 0, bestY = Infinity;
    for (let c = 0; c + span <= cols; c++) {
      const top = Math.max(...bottoms.slice(c, c + span)) + GAP;
      if (top < bestY) { bestY = top; best = c; }
    }
    const y = Math.max(0, Math.ceil(bestY)); // otomatik yerleşimde yuvarlama yok: kartlar arası tam GAP kalır
    const h = heights[it.id] ?? DEFAULT_H;
    for (let c = best; c < best + span; c++) bottoms[c] = y + h;
    return { ...it, col: best, y };
  });
}

// İşaretçi konumundan (kapın içinde, px) sütun, y (SNAP'e oturur) ve dar kart için sütun içi kayma.
// w verilirse kart piksel genişliğindedir: sütun kenarlarına (sol/sağ hizalı) ±12 px'te yapışır, aksi halde serbest durur.
export function snapPos(px: number, py: number, grab: { dx: number; dy: number }, colW: number, cols: number, span: number, w?: number): { col: number; y: number; ox: number } {
  const y = Math.max(0, Math.round((py - grab.dy) / SNAP) * SNAP);
  if (w === undefined) return { col: Math.max(0, Math.min(cols - span, Math.round((px - grab.dx) / (colW + GAP)))), y, ox: 0 };
  const total = cols * colW + (cols - 1) * GAP;
  let left = Math.max(0, Math.min(total - w, px - grab.dx));
  for (let c = 0; c < cols; c++) {
    const L = c * (colW + GAP);
    const edges = w < colW ? [L, L + colW - w] : [L];
    const hit = edges.find((e) => Math.abs(left - e) <= 12 && e >= 0 && e <= total - w);
    if (hit !== undefined) { left = hit; break; }
  }
  const col = Math.min(cols - 1, Math.floor(left / (colW + GAP)));
  return { col, y, ox: Math.max(0, Math.round(left - col * (colW + GAP))) };
}

export const bottomOf = (placed: Record<string, Placed>) => Object.values(placed).reduce((m, r) => Math.max(m, r.y + r.h), 0);

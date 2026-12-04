// Parsel ızgarası: ekran sabit hücrelere bölünür, her kart tamsayı hücrelerle (c, r, w, h) tanımlanır.
// Saf mantık. Değişmezler: çakışma yok; kilitli kart hiç oynamaz; bırakma/boyutlandırma başka kartı ASLA itmez
// (hedef doluysa kart en yakın boş yere iner); sütun sayısı değişince konumlar geri dönüşümlü (reflow yalnızca görünümdür).
import type { At, Item, Size } from './types';

export const GAP = 16;
export const ROW = 24; // satır birimi (px): ince, böylece kart yüksekliği içeriğe yakın oturur
export const UNIT = 86; // sütun birimi hedefi (px); gerçek genişlik pencereye göre esner
export const MIN_COLS = 6;
export const SIZE_W: Record<Size, number> = { S: 3, M: 6, L: 9 };
export const MIN_H = 4;
export const DEFAULT_H = 8; // h henüz ölçülmemiş kartların geçici yüksekliği (satır)

export interface Cell { c: number; r: number; w: number; h: number }

export const minW = (it: Pick<Item, 'kind'>) => (it.kind === 'widget' ? 3 : 2);
export const maxW = 64;

// Sütun sayısı: en yakın tam sayıya yuvarlanır, sütun genişliği boşluğu doldurmak için esner.
export const colsFor = (avail: number) => Math.max(MIN_COLS, Math.round((avail + GAP) / (UNIT + GAP)));
export const colWFor = (avail: number, cols: number) => Math.floor((avail - (cols - 1) * GAP) / cols);

export const overlaps = (a: Cell, b: Cell) => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h;
export const fits = (cell: Cell, others: Cell[], cols: number) =>
  cell.c >= 0 && cell.r >= 0 && cell.w >= 1 && cell.h >= 1 && cell.c + cell.w <= cols && !others.some((o) => overlaps(cell, o));
export const bottomRow = (cells: Cell[]) => cells.reduce((m, c) => Math.max(m, c.r + c.h), 0);
export const needRows = (px: number) => Math.max(MIN_H, Math.ceil((px + GAP) / (ROW + GAP) - 0.001));

// Kaydedilmiş hücreyi sütun sayısına sığacak şekilde kırpar (yalnızca görünüm).
export function clampCell(at: At, it: Pick<Item, 'kind'>, cols: number): Cell {
  const w = Math.min(Math.max(at.w, minW(it)), Math.min(cols, maxW));
  return { c: Math.max(0, Math.min(at.c, cols - w)), r: Math.max(0, at.r), w, h: Math.max(MIN_H, at.h ?? DEFAULT_H) };
}

// İstenen hücreye en yakın boş dikdörtgen (Manhattan uzaklığı; eşitlikte aynı satır, sonra aşağı, sonra sol). Deterministik.
export function findFree(want: Cell, others: Cell[], cols: number, near: { c: number; r: number } = want): Cell {
  const w = Math.min(want.w, cols);
  const maxC = cols - w;
  const maxR = Math.max(bottomRow(others) + 1, near.r);
  let best: Cell | null = null;
  let bestKey: [number, number, number, number] | null = null;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      const dc = c - near.c, dr = r - near.r;
      const key: [number, number, number, number] = [Math.abs(dc) + Math.abs(dr), Math.abs(dr), dr < 0 ? 1 : 0, dc];
      if (bestKey && !less(key, bestKey)) continue;
      const cell = { c, r, w, h: want.h };
      if (fits(cell, others, cols)) { best = cell; bestKey = key; }
    }
  }
  return best ?? { c: 0, r: maxR, w, h: want.h };
}
const less = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) { if (a[i]! !== b[i]!) return a[i]! < b[i]!; } return false; };

// Görünüm çözümü: kilitli kartlar önce (kayıtlı yerlerinde), sonra (r, c, dizin) sırası; yer doluysa en yakın boş yer.
// Hiçbir şeyi kaydetmez. Konumsuz (at yok) öğeler haritada yer almaz.
export function reflow(items: Item[], cols: number): Record<string, Cell> {
  const out: Record<string, Cell> = {};
  const placed: Cell[] = [];
  const list = items
    .map((it, i) => ({ it, i }))
    .filter(({ it }) => it.at)
    .sort((a, b) => Number(!!b.it.locked) - Number(!!a.it.locked) || a.it.at!.r - b.it.at!.r || a.it.at!.c - b.it.at!.c || a.i - b.i);
  for (const { it } of list) {
    const want = clampCell(it.at!, it, cols);
    const cell = fits(want, placed, cols) ? want : findFree(want, placed, cols);
    placed.push(cell);
    out[it.id] = cell;
  }
  return out;
}

// Kartın altı boşsa içeriğe göre en çok `want` satıra kadar uzatır; sığan en büyük yükseklik (küçülme yok).
export function growTo(cell: Cell, want: number, others: Cell[], cols: number): number {
  for (let h = want; h > cell.h; h--) if (fits({ ...cell, h }, others, cols)) return h;
  return cell.h;
}

// Boyutlandırmada istenen (w, h) komşulara çarpıyorsa sığan en büyüğüne indirir (önce genişlik korunur). Komşu itilmez.
export function clampSize(cell: Cell, want: { w: number; h: number }, others: Cell[], cols: number, min: { w: number; h: number }): Cell {
  const w0 = Math.min(want.w, cols - cell.c), h0 = Math.max(want.h, min.h);
  for (let w = Math.max(w0, min.w); w >= min.w; w--) {
    for (let h = h0; h >= min.h; h--) {
      const c = { ...cell, w, h };
      if (fits(c, others, cols)) return c;
    }
  }
  return cell;
}

// Konumsuz ve h'si olmayan öğeleri tamamlar: konumsuzlar ilk boş yere (sol üstten) gider; h içeriğe göre (sığıyorsa) büyür.
// rows: ölçülen içerik satırı. Dönen öğelerin hepsinin at'ı vardır (kalıcı yapmak için onAssign'a verilir).
export function complete(items: Item[], cols: number, rows: Record<string, number>): Item[] {
  const base = reflow(items, cols);
  const cells: Record<string, Cell> = { ...base };
  const taken = () => Object.values(cells);
  // 1) konumsuzlar
  for (const it of items) {
    if (it.at) continue;
    const want: Cell = { c: 0, r: 0, w: Math.min(SIZE_W[it.size], cols), h: Math.max(MIN_H, rows[it.id] ?? DEFAULT_H) };
    cells[it.id] = findFree(want, taken(), cols, { c: 0, r: 0 });
  }
  // 2) h'si olmayanlar: içeriğe göre uzat (altı boşsa), kısa içerikte küçük kal
  for (const it of items) {
    if (it.at?.h !== undefined) continue;
    const cell = cells[it.id]!;
    const others = taken().filter((o) => o !== cell);
    const need = rows[it.id];
    if (need === undefined) continue;
    const h = need >= cell.h ? growTo(cell, need, others, cols) : Math.max(MIN_H, need);
    cells[it.id] = { ...cell, h };
  }
  return items.map((it) => {
    const cell = cells[it.id];
    if (!cell) return it;
    if (it.at && it.at.h !== undefined) return it;
    return { ...it, at: { c: cell.c, r: cell.r, w: cell.w, h: cell.h } };
  });
}

export const cellToAt = (c: Cell): At => ({ c: c.c, r: c.r, w: c.w, h: c.h });

// Menüdeki Küçük/Orta/Büyük vurgusu: özel genişlikte hiçbiri seçili görünmez.
export const sizeOfItem = (it: Item): Size | undefined => {
  const w = it.at?.w ?? SIZE_W[it.size];
  return (Object.keys(SIZE_W) as Size[]).find((s) => SIZE_W[s] === w);
};

// Otomatik (masonry) düzen için kaba sütun aralığı: 3 birim = 1 kaba sütun (~290 px).
export const autoSpan = (it: Item) => Math.max(1, Math.round((it.at?.w ?? SIZE_W[it.size]) / 3));

// Hücre → piksel
export const px = {
  left: (c: number, colW: number) => c * (colW + GAP),
  top: (r: number) => r * (ROW + GAP),
  width: (w: number, colW: number) => w * colW + (w - 1) * GAP,
  height: (h: number) => h * ROW + (h - 1) * GAP,
};

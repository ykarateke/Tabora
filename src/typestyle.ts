// Kart yazı stili: kalınlık, boyut, link satır aralığı. Genel ayar kökte, kart başına satır içi CSS değişkeni olarak uygulanır.
export interface TypeStyle { titleWeight: number; linkWeight: number; titleSize: number; linkSize: number; gap: number }

export const DEFAULT_TYPE: TypeStyle = { titleWeight: 600, linkWeight: 500, titleSize: 16, linkSize: 14, gap: 2 };

const RANGE: Record<keyof TypeStyle, [number, number]> = {
  titleWeight: [400, 800], linkWeight: [400, 800], titleSize: [13, 22], linkSize: [12, 18], gap: [0, 12],
};
export const TYPE_RANGE = RANGE;

const num = (k: keyof TypeStyle, v: unknown): number | undefined => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  const [min, max] = RANGE[k];
  const c = Math.min(max, Math.max(min, v));
  return k.endsWith('Weight') ? Math.round(c / 100) * 100 : Math.round(c);
};

// Yalnızca geçerli alanlar kalır (kart başına kısmi üstüne yazma için de kullanılır).
export function sanitizeTypePartial(raw: unknown): Partial<TypeStyle> {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Partial<TypeStyle> = {};
  for (const k of Object.keys(RANGE) as (keyof TypeStyle)[]) {
    const v = num(k, r[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}
export const sanitizeType = (raw: unknown): TypeStyle => ({ ...DEFAULT_TYPE, ...sanitizeTypePartial(raw) });

export function typeVars(t: Partial<TypeStyle>): Record<string, string> {
  const v: Record<string, string> = {};
  if (t.titleWeight !== undefined) v['--t-tw'] = String(t.titleWeight);
  if (t.linkWeight !== undefined) v['--t-lw'] = String(t.linkWeight);
  if (t.titleSize !== undefined) v['--t-ts'] = `${t.titleSize}px`;
  if (t.linkSize !== undefined) v['--t-ls'] = `${t.linkSize}px`;
  if (t.gap !== undefined) v['--t-gap'] = `${t.gap}px`;
  return v;
}

export function applyType(t: TypeStyle) {
  for (const [k, v] of Object.entries(typeVars(t))) document.documentElement.style.setProperty(k, v);
}

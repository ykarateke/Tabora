// Kart (cam yüzey) görünümü: ayarlar, hazır stiller ve CSS değişkenlerinin hesabı.
// Kart rengi özelleştirilince yazı rengi, kartın arkadaki görselle birleşmiş etkin rengine göre otomatik seçilir.
import { contrast, hexToRgb, rgbToHex, type RGB } from './color';

export interface CardStyle { opacity: number; blur: number; color: string | null; radius: number; border: boolean; shadow: boolean }

export const DEFAULT_CARD: CardStyle = { opacity: 0.68, blur: 18, color: null, radius: 20, border: true, shadow: false };

export const PRESETS: { id: string; name: string; card: CardStyle }[] = [
  { id: 'cam', name: 'Cam', card: DEFAULT_CARD },
  { id: 'buzlu', name: 'Buzlu', card: { ...DEFAULT_CARD, opacity: 0.45, blur: 28 } },
  { id: 'mat', name: 'Mat', card: { ...DEFAULT_CARD, opacity: 0.92, blur: 4, shadow: true } },
  { id: 'seffaf', name: 'Şeffaf', card: { ...DEFAULT_CARD, opacity: 0.18, blur: 6 } },
  { id: 'koyu', name: 'Koyu cam', card: { ...DEFAULT_CARD, color: '#1a1714', opacity: 0.62, blur: 20 } },
];

export const SWATCHES: { name: string; color: string }[] = [
  { name: 'Beyaz', color: '#ffffff' }, { name: 'Krem', color: '#f1e7d3' }, { name: 'Siyah', color: '#14110f' },
  { name: 'Mavi', color: '#3b6ea5' }, { name: 'Yeşil', color: '#4f7a5a' }, { name: 'Mor', color: '#6a5a9a' }, { name: 'Pembe', color: '#b5687a' },
];

const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
export const isHexColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isHex = isHexColor;

// Dışarıdan gelen (storage/dosya) değerleri doğrular; geçersiz alan varsayılana döner.
export function sanitizeCard(raw: unknown): CardStyle {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    opacity: clamp(r.opacity, 0.1, 1, DEFAULT_CARD.opacity),
    blur: Math.round(clamp(r.blur, 0, 40, DEFAULT_CARD.blur)),
    color: isHex(r.color) ? r.color.toLowerCase() : null,
    radius: Math.round(clamp(r.radius, 0, 32, DEFAULT_CARD.radius)),
    border: typeof r.border === 'boolean' ? r.border : DEFAULT_CARD.border,
    shadow: typeof r.shadow === 'boolean' ? r.shadow : DEFAULT_CARD.shadow,
  };
}

// Mevcut değerlerle eşleşen hazır stilin kimliği; yoksa null ("Özel").
export const matchPreset = (c: CardStyle) =>
  PRESETS.find((p) => Math.abs(p.card.opacity - c.opacity) < 0.005 && p.card.blur === c.blur && p.card.color === c.color && p.card.radius === c.radius && p.card.border === c.border && p.card.shadow === c.shadow)?.id ?? null;

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t];
const rgba = (c: RGB, a: number) => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;

const INK_DARK: RGB = [18, 15, 13];
const INK_LIGHT: RGB = [250, 247, 240];

export interface CardCtx { theme: 'light' | 'dark'; paper: string; ink: string; bg: string }

// Kartın üstündeki yazı için en iyi renk: temanın yazı rengi yeterliyse o, değilse kontrastı yüksek olan.
export function pickText(effectiveBg: RGB, themeInk: RGB | null): { text: RGB; ratio: number } {
  if (themeInk) {
    const r = contrast(themeInk, effectiveBg);
    if (r >= 4.5) return { text: themeInk, ratio: r };
  }
  const d = contrast(INK_DARK, effectiveBg), l = contrast(INK_LIGHT, effectiveBg);
  return d >= l ? { text: INK_DARK, ratio: d } : { text: INK_LIGHT, ratio: l };
}

let lastRatio = 21;
let last: { card: CardStyle; ctx: CardCtx } | null = null; // kart başına renk için son genel bağlam
// Ayarlar ekranı okunabilirlik uyarısı için son hesaplanan yazı/zemin kontrastı.
export const glassContrast = () => lastRatio;

export function applyCard(card: CardStyle, ctx: CardCtx) {
  last = { card, ctx };
  const paper = hexToRgb(ctx.paper);
  const solid: RGB = card.color ? hexToRgb(card.color) : ctx.theme === 'light' ? mix(paper, [255, 255, 255], 0.4) : mix(paper, [0, 0, 0], 0.25);
  const effective = mix(hexToRgb(ctx.bg), solid, card.opacity);
  const { text, ratio } = pickText(effective, card.color ? null : hexToRgb(ctx.ink));
  lastRatio = ratio;

  const line = rgba(text, 0.13);
  const set = (k: string, v: string) => document.documentElement.style.setProperty(k, v);
  set('--glass', rgba(solid, card.opacity));
  set('--glass-solid', rgbToHex(solid));
  set('--glass-blur', `${card.blur}px`);
  set('--glass-radius', `${card.radius}px`);
  set('--glass-border', card.border ? line : 'transparent');
  set('--glass-shadow', card.shadow ? '0 8px 24px rgba(0, 0, 0, .14)' : 'none');
  set('--glass-text', rgbToHex(text));
  set('--glass-text-2', rgba(text, 0.62));
  set('--glass-line', line);
}

// Tek bir kartın kendi rengi için satır içi CSS değişkenleri. Genel saydamlık/bulanıklık korunur;
// zemin değişirse yazı rengi arkadaki temsili renge göre yeniden seçilir.
export function cardVars(color: string, tint: 'fill' | 'stripe' | 'both' = 'fill'): Record<string, string> {
  const v: Record<string, string> = {};
  if ((tint === 'fill' || tint === 'both') && last) {
    const solid = hexToRgb(color);
    const { text } = pickText(mix(hexToRgb(last.ctx.bg), solid, last.card.opacity), null);
    const line = rgba(text, 0.13);
    v['--glass'] = rgba(solid, last.card.opacity);
    v['--glass-solid'] = rgbToHex(solid);
    v['--glass-text'] = rgbToHex(text);
    v['--glass-text-2'] = rgba(text, 0.62);
    v['--glass-line'] = line;
    v['--glass-border'] = last.card.border ? line : 'transparent';
  }
  if (tint === 'stripe' || tint === 'both') v['--stripe-layer'] = `linear-gradient(${color}, ${color})`;
  return v;
}

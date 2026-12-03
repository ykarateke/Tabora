import type { IconName } from './icons';
import { applyMode, applyPalette, modeFromImage, paletteById, PALETTES } from './palettes';
import { isHex, type ImageLook } from './wallpaper';
import { read, write } from './store';
import { currentHour, isDay } from './time';

export type ThemePref = 'auto' | 'light' | 'dark';

export const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=', icon: 'brand-google' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=', icon: 'duckduckgo' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=', icon: 'brave' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=', icon: 'brand-bing' },
} as const satisfies Record<string, { name: string; url: string; icon: IconName }>;
export type EngineId = keyof typeof ENGINES;

export interface Settings {
  palette: string; theme: ThemePref; animated: boolean; engine: EngineId;
  bg: 'palette' | 'image'; imageLook: ImageLook | null; dim: number; blur: number;
  layout: 'free' | 'auto';
}
export const DEFAULTS: Settings = {
  palette: 'murekkep', theme: 'auto', animated: true, engine: 'google',
  bg: 'palette', imageLook: null, dim: 0.1, blur: 0, layout: 'free',
};

const clamp = (v: unknown, min: number, max: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;

function sanitizeLook(raw: unknown): ImageLook | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== 'object') return null;
  if (!isHex(r.avg) || !isHex(r.dominant) || !isHex(r.accent) || typeof r.luma !== 'number') return null;
  const thumb = typeof r.thumb === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(r.thumb) && r.thumb.length < 6000 ? r.thumb : '';
  return { avg: r.avg, dominant: r.dominant, accent: r.accent, luma: clamp(r.luma, 0, 1, 0.5), thumb };
}

// Dışarıdan gelen (storage/dosya) değerleri doğrula; geçersiz alan varsayılana döner.
export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const imageLook = sanitizeLook(r.imageLook);
  return {
    palette: PALETTES.some((p) => p.id === r.palette) ? (r.palette as string) : DEFAULTS.palette,
    theme: r.theme === 'light' || r.theme === 'dark' || r.theme === 'auto' ? r.theme : DEFAULTS.theme,
    animated: typeof r.animated === 'boolean' ? r.animated : DEFAULTS.animated,
    engine: typeof r.engine === 'string' && r.engine in ENGINES ? (r.engine as EngineId) : DEFAULTS.engine,
    imageLook,
    bg: r.bg === 'image' && imageLook ? 'image' : 'palette',
    dim: clamp(r.dim, 0, 0.7, DEFAULTS.dim),
    blur: clamp(r.blur, 0, 20, DEFAULTS.blur),
    layout: r.layout === 'auto' ? 'auto' : 'free',
  };
}

export const loadSettings = async () => sanitize(await read('settings'));

// Senkron ayna: açılışta storage okunana kadar yanlış renk flaşı olmasın (asıl kaynak storage.local).
const LOOK_KEY = 'tabora:look';
export async function saveSettings(s: Settings) {
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(s)); } catch {}
  await write('settings', s);
}

type Look = Pick<Settings, 'palette' | 'theme' | 'bg' | 'imageLook' | 'dim' | 'blur'>;

export function resolveTheme(look: Look, hour: number): 'light' | 'dark' {
  if (look.theme !== 'auto') return look.theme;
  if (look.bg === 'image' && look.imageLook) return look.imageLook.luma > 0.55 ? 'light' : 'dark';
  return isDay(hour) ? 'light' : 'dark';
}
// Sabit tema: gökyüzü hep gündüz (12) ya da hep gece (23) görünür.
export const skyHour = (t: ThemePref, hour: number) => (t === 'auto' ? hour : t === 'light' ? 12 : 23);

export function applyLook(look: Look, hour: number) {
  const theme = resolveTheme(look, hour);
  const root = document.documentElement;
  if (look.bg === 'image' && look.imageLook) applyMode(modeFromImage(look.imageLook, theme), theme);
  else applyPalette(paletteById(look.palette), theme);
  root.dataset.bg = look.bg === 'image' && look.imageLook ? 'image' : 'palette';
  root.style.setProperty('--dim', String(look.dim));
  root.style.setProperty('--dimrgb', theme === 'light' ? '255,255,255' : '0,0,0');
  root.style.setProperty('--bgblur', `${look.blur}px`);
  root.style.setProperty('--thumb', look.imageLook?.thumb ? `url("${look.imageLook.thumb}")` : 'none');
}

export function bootLook() {
  let look: unknown = null;
  try { look = JSON.parse(localStorage.getItem(LOOK_KEY) ?? 'null'); } catch {}
  applyLook(sanitize(look), currentHour());
}

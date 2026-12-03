import { applyPalette, paletteById, PALETTES } from './palettes';
import { read, write } from './store';
import { currentHour, isDay } from './time';

export type ThemePref = 'auto' | 'light' | 'dark';

export const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
} as const;
export type EngineId = keyof typeof ENGINES;

export interface Settings { palette: string; theme: ThemePref; animated: boolean; engine: EngineId }
export const DEFAULTS: Settings = { palette: 'murekkep', theme: 'auto', animated: true, engine: 'google' };

// Dışarıdan gelen (storage/dosya) değerleri doğrula; geçersiz alan varsayılana döner.
export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    palette: PALETTES.some((p) => p.id === r.palette) ? (r.palette as string) : DEFAULTS.palette,
    theme: r.theme === 'light' || r.theme === 'dark' || r.theme === 'auto' ? r.theme : DEFAULTS.theme,
    animated: typeof r.animated === 'boolean' ? r.animated : DEFAULTS.animated,
    engine: typeof r.engine === 'string' && r.engine in ENGINES ? (r.engine as EngineId) : DEFAULTS.engine,
  };
}

export const loadSettings = async () => sanitize(await read('settings'));

// Senkron ayna: açılışta storage okunana kadar yanlış renk flaşı olmasın (asıl kaynak storage.local).
const LOOK_KEY = 'tabora:look';
export async function saveSettings(s: Settings) {
  try { localStorage.setItem(LOOK_KEY, JSON.stringify({ palette: s.palette, theme: s.theme })); } catch {}
  await write('settings', s);
}

export const resolveTheme = (t: ThemePref, hour: number) => (t === 'auto' ? (isDay(hour) ? 'light' : 'dark') : t);
// Sabit tema: gökyüzü hep gündüz (12) ya da hep gece (23) görünür.
export const skyHour = (t: ThemePref, hour: number) => (t === 'auto' ? hour : t === 'light' ? 12 : 23);

export const applyLook = (look: Pick<Settings, 'palette' | 'theme'>, hour: number) =>
  applyPalette(paletteById(look.palette), resolveTheme(look.theme, hour));

export function bootLook() {
  let look: unknown = null;
  try { look = JSON.parse(localStorage.getItem(LOOK_KEY) ?? 'null'); } catch {}
  applyLook(sanitize(look), currentHour());
}

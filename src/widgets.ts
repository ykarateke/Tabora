// Widget tanımları (saf veri): ad, açıklama, varsayılan boyut/ayar ve ayar doğrulayıcıları.
// UI bileşenleri entrypoints/newtab/widgets/ altında; yeni widget = bir meta + bir bileşen.
import type { IconName } from './icons';
import { isEngine, type EngineId } from './engines';
import type { Size, WidgetType } from './types';

export const WIDGET_TYPES: WidgetType[] = ['clock', 'todo', 'notes', 'pomodoro', 'countdown', 'weather', 'calendar', 'search'];

export const WIDGETS: Record<WidgetType, { name: string; desc: string; size: Size; icon: IconName }> = {
  clock: { name: 'Saat ve tarih', desc: 'Büyük saat, tarih ve istediğin saat dilimleri.', size: 'S', icon: 'clock' },
  todo: { name: 'Yapılacaklar', desc: 'Hızlı görev listesi, işaretle ve sil.', size: 'S', icon: 'checklist' },
  notes: { name: 'Notlar', desc: 'Kendiliğinden kaydedilen serbest not alanı.', size: 'S', icon: 'notes' },
  pomodoro: { name: 'Pomodoro', desc: 'Odak ve mola zamanlayıcısı; yenilesen de devam eder.', size: 'S', icon: 'clock-play' },
  countdown: { name: 'Sayaç', desc: 'Bir tarihe ne kadar kaldığını gösterir.', size: 'S', icon: 'hourglass' },
  search: { name: 'Arama', desc: 'Seçtiğin arama motoruyla hızlı arama kutusu.', size: 'S', icon: 'search' },
  calendar: { name: 'Takvim', desc: 'Aylık takvim; bugün vurgulu, hafta başlangıcı Ayarlar > Bölge\'den.', size: 'S', icon: 'calendar' },
  weather: { name: 'Hava durumu', desc: 'Şehrin için güncel durum ve 3 günlük tahmin (open-meteo.com).', size: 'S', icon: 'temperature-sun' },
};

export interface SearchConfig { engine: EngineId }
export interface ClockConfig { h24: boolean; seconds: boolean; zones: string[] }
export interface TodoItem { id: string; text: string; done: boolean }
export interface TodoConfig { items: TodoItem[]; hideDone: boolean }
export interface NotesConfig { text: string }
export interface PomodoroConfig { work: number; brk: number; mode: 'work' | 'break'; endsAt: number | null; left: number | null }
export interface CountdownConfig { name: string; target: string }
export interface WeatherCache { t: number; temp: number; code: number; wind: number; days: { d: string; min: number; max: number; code: number }[] }
export interface WeatherConfig { city: string; lat: number | null; lon: number | null; ack: boolean; cache: WeatherCache | null }

export function defaultConfig(type: WidgetType): unknown {
  switch (type) {
    case 'clock': return { h24: true, seconds: false, zones: [] } satisfies ClockConfig;
    case 'todo': return { items: [], hideDone: false } satisfies TodoConfig;
    case 'notes': return { text: '' } satisfies NotesConfig;
    case 'pomodoro': return { work: 25, brk: 5, mode: 'work', endsAt: null, left: null } satisfies PomodoroConfig;
    case 'countdown': return { name: '', target: '' } satisfies CountdownConfig;
    case 'calendar': return {};
    case 'search': return { engine: 'google' } satisfies SearchConfig;
    case 'weather': return { city: '', lat: null, lon: null, ack: false, cache: null } satisfies WeatherConfig;
  }
}

type R = Record<string, unknown>;
const obj = (v: unknown): R => (v && typeof v === 'object' ? (v as R) : {});
const num = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

const validZone = (z: string) => { try { new Intl.DateTimeFormat('tr', { timeZone: z }); return true; } catch { return false; } };

export function sanitizeConfig(type: WidgetType, raw: unknown): unknown {
  const r = obj(raw);
  const d = defaultConfig(type) as R;
  switch (type) {
    case 'clock':
      return { h24: bool(r.h24, true), seconds: bool(r.seconds, false), zones: (Array.isArray(r.zones) ? r.zones : []).filter((z): z is string => typeof z === 'string' && validZone(z)).slice(0, 4) };
    case 'todo':
      return {
        hideDone: bool(r.hideDone, false),
        items: (Array.isArray(r.items) ? r.items : []).slice(0, 200).map((x) => { const o = obj(x); return { id: text(o.id, 64) || crypto.randomUUID(), text: text(o.text, 300), done: bool(o.done, false) }; }).filter((x) => x.text),
      };
    case 'notes':
      return { text: text(r.text, 20000) };
    case 'pomodoro':
      return {
        work: num(r.work, 1, 180, 25), brk: num(r.brk, 1, 60, 5), mode: r.mode === 'break' ? 'break' : 'work',
        endsAt: typeof r.endsAt === 'number' && Number.isFinite(r.endsAt) ? r.endsAt : null,
        left: typeof r.left === 'number' && Number.isFinite(r.left) && r.left >= 0 ? r.left : null,
      };
    case 'countdown':
      return { name: text(r.name, 80), target: /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(String(r.target)) ? String(r.target) : '' };
    case 'calendar':
      return {};
    case 'search':
      return { engine: isEngine(r.engine) ? r.engine : 'google' };
    case 'weather': {
      const c = obj(r.cache);
      const days = (Array.isArray(c.days) ? c.days : []).slice(0, 3).map((x) => { const o = obj(x); return { d: text(o.d, 10), min: num(o.min, -90, 70, 0), max: num(o.max, -90, 70, 0), code: num(o.code, 0, 99, 0) }; });
      return {
        city: text(r.city, 80), lat: typeof r.lat === 'number' ? num(r.lat, -90, 90, 0) : null, lon: typeof r.lon === 'number' ? num(r.lon, -180, 180, 0) : null, ack: bool(r.ack, false),
        cache: typeof c.t === 'number' ? { t: c.t, temp: num(c.temp, -90, 70, 0), code: num(c.code, 0, 99, 0), wind: num(c.wind, 0, 400, 0), days } : null,
      };
    }
  }
  return d;
}

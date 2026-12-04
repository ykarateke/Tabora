// Bölge ve biçim: saat (24h/12h), tarih sırası, hafta başı, sıcaklık birimi. "auto" tarayıcı diline göre algılanır.
export type DateOrder = 'dmy' | 'mdy' | 'ymd';
export interface Region { mode: 'auto' | 'manual'; hour: '24' | '12'; date: DateOrder; week: 'mon' | 'sun'; unit: 'c' | 'f' }
export interface Resolved { hour12: boolean; order: DateOrder; weekStart: 0 | 1; unit: 'c' | 'f'; locale: string }

export const DEFAULT_REGION: Region = { mode: 'auto', hour: '24', date: 'dmy', week: 'mon', unit: 'c' };

export function sanitizeRegion(raw: unknown): Region {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    mode: r.mode === 'manual' ? 'manual' : 'auto',
    hour: r.hour === '12' ? '12' : '24',
    date: r.date === 'mdy' || r.date === 'ymd' ? r.date : 'dmy',
    week: r.week === 'sun' ? 'sun' : 'mon',
    unit: r.unit === 'f' ? 'f' : 'c',
  };
}

const F_REGIONS = ['US', 'LR', 'MM', 'BS', 'BZ', 'KY', 'PW'];
const SUN_REGIONS = ['US', 'CA', 'MX', 'BR', 'JP', 'IL', 'IN', 'AU', 'PH', 'SA', 'ZA', 'KR', 'TW', 'HK'];

const safeLocale = (lang: string) => { try { return new Intl.Locale(lang); } catch { return new Intl.Locale('tr'); } };

// Tarayıcı dilinden (tr-TR, en-US…) biçimleri çıkarır.
export function detectRegion(lang: string): Region {
  const loc = safeLocale(lang);
  const tag = loc.toString();
  const region = loc.maximize().region ?? '';
  const hour12 = new Intl.DateTimeFormat(tag, { hour: 'numeric' }).resolvedOptions().hour12 ?? false;
  const parts = new Intl.DateTimeFormat(tag, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(2000, 10, 25)).filter((p) => p.type !== 'literal').map((p) => p.type);
  const order: DateOrder = parts[0] === 'year' ? 'ymd' : parts[0] === 'month' ? 'mdy' : 'dmy';
  const wi = (loc as unknown as { weekInfo?: { firstDay: number }; getWeekInfo?: () => { firstDay: number } });
  const first = wi.getWeekInfo?.().firstDay ?? wi.weekInfo?.firstDay;
  const week = first !== undefined ? (first === 7 ? 'sun' : 'mon') : SUN_REGIONS.includes(region) ? 'sun' : 'mon';
  return { mode: 'auto', hour: hour12 ? '12' : '24', date: order, week, unit: F_REGIONS.includes(region) ? 'f' : 'c' };
}

export function resolveRegion(r: Region, lang: string): Resolved {
  const v = r.mode === 'auto' ? detectRegion(lang) : r;
  return { hour12: v.hour === '12', order: v.date, weekStart: v.week === 'sun' ? 0 : 1, unit: v.unit, locale: safeLocale(lang).toString() };
}

const pad = (n: number) => String(n).padStart(2, '0');
// Sayısal tarih: GG/AA/YYYY, AA/GG/YYYY, YYYY-AA-GG.
export function formatDate(d: Date, order: DateOrder): string {
  const [y, m, day] = [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())];
  return order === 'dmy' ? `${day}/${m}/${y}` : order === 'mdy' ? `${m}/${day}/${y}` : `${y}-${m}-${day}`;
}
// Uzun tarih (ay adıyla); gün/ay/yıl sırası ayara uyar. dmy: "4 Aralık 2026 Cuma", mdy: "Cuma, Aralık 4, 2026", ymd: "2026 Aralık 4 Cuma".
export function formatLongDate(d: Date, order: DateOrder, locale: string): string {
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale, o);
  const [day, month, year, wd] = [f({ day: 'numeric' }), f({ month: 'long' }), f({ year: 'numeric' }), f({ weekday: 'long' })];
  return order === 'dmy' ? `${day} ${month} ${year} ${wd}` : order === 'mdy' ? `${wd}, ${month} ${day}, ${year}` : `${year} ${month} ${day} ${wd}`;
}

export const toUnit = (c: number, unit: 'c' | 'f') => (unit === 'f' ? c * 9 / 5 + 32 : c);
export const tempLabel = (c: number, unit: 'c' | 'f') => `${Math.round(toUnit(c, unit))}°`;

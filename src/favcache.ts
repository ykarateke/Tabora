// Link ikonu önbelleği: ilk yüklenen _favicon görseli host başına küçük PNG data URL olarak saklanır; sonraki açılışlarda
// senkron okunur (ağ/tarayıcı IPC beklemeden anında çizilir). Başarısız host'lar 1 gün boyunca tekrar denenmez. Saf mantık + localStorage.
const KEY = 'tabora:fav';
export const FAV_MAX_CHARS = 500_000; // toplam boyut sınırı; aşılırsa en eski kullanılanlar atılır
export const FAIL_MS = 86_400_000; // 1 gün

export const STALE_MS = 86_400_000; // 1 gün: önbellekteki ikon arka planda yeniden doğrulanır (örn. site sonradan ziyaret edilince gerçek ikon gelsin)
export interface FavEntry { d?: string; f?: number; t: number; c?: number } // d: data URL, f: başarısızlık zamanı, t: son kullanım, c: önbelleğe alınma zamanı
export type FavMap = Record<string, FavEntry>;

export const hostOf = (url: string): string | null => { try { return new URL(url).hostname.toLowerCase() || null; } catch { return null; } };

const size = (m: FavMap) => Object.entries(m).reduce((n, [k, e]) => n + k.length + (e.d?.length ?? 0) + 24, 0);

// Boyut sınırını aşınca en eski kullanılandan başlayıp atar (saf).
export function prune(m: FavMap, max = FAV_MAX_CHARS): FavMap {
  const out = { ...m };
  if (size(out) <= max) return out;
  for (const [k] of Object.entries(out).sort((a, b) => a[1].t - b[1].t)) {
    delete out[k];
    if (size(out) <= max) break;
  }
  return out;
}

export const putFav = (m: FavMap, host: string, data: string, now = Date.now(), max = FAV_MAX_CHARS): FavMap => prune({ ...m, [host]: { d: data, t: now, c: now } }, max);
export const putFail = (m: FavMap, host: string, now = Date.now()): FavMap => ({ ...m, [host]: { f: now, t: now } });

export function sanitizeFavs(raw: unknown): FavMap {
  const out: FavMap = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, e] of Object.entries(raw as Record<string, any>)) {
    if (!e || typeof e !== 'object' || typeof e.t !== 'number') continue;
    if (typeof e.d === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(e.d) && e.d.length < 20_000) out[k] = { d: e.d, t: e.t, c: typeof e.c === 'number' ? e.c : e.t };
    else if (typeof e.f === 'number') out[k] = { f: e.f, t: e.t };
  }
  return out;
}

// ---- localStorage + sayfa içi önbellek (yalnızca tarayıcıda) ----
let mem: FavMap | null = null;
const load = (): FavMap => {
  if (mem) return mem;
  try { mem = sanitizeFavs(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { mem = {}; }
  return mem;
};
let timer = 0;
const save = () => { // yazmalar toplanır (kart başına ayrı yazılmasın)
  clearTimeout(timer);
  timer = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* kota dolu: önbellek sessizce devre dışı */ } }, 400);
};

export function cachedFav(url: string): { data?: string; failed: boolean; stale?: boolean } {
  const host = hostOf(url);
  const e = host ? load()[host] : undefined;
  if (!e) return { failed: false };
  if (e.d) return { data: e.d, failed: false, stale: Date.now() - (e.c ?? e.t) > STALE_MS };
  return { failed: !!e.f && Date.now() - e.f < FAIL_MS };
}

// Yüklenmiş <img>'den 48 px PNG üretip saklar (aynı kaynak olduğu için tuval kirlenmez).
export function cacheFromImg(url: string, img: HTMLImageElement) {
  const host = hostOf(url);
  if (!host || !img.naturalWidth || load()[host]?.d) return;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    c.getContext('2d')!.drawImage(img, 0, 0, 48, 48);
    mem = putFav(load(), host, c.toDataURL('image/png'));
    save();
  } catch { /* tuval okunamadı: önbelleksiz devam */ }
}

export function markFavFailed(url: string) {
  const host = hostOf(url);
  if (!host) return;
  mem = putFail(load(), host);
  save();
}

// Eskiyen önbellek kaydını arka planda yeniler (oturum başına host başına bir kez); yeni ikon bir sonraki açılışta gelir.
const refreshing = new Set<string>();
export function refreshFav(url: string, src: string) {
  const host = hostOf(url);
  if (!host || refreshing.has(host)) return;
  refreshing.add(host);
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      c.getContext('2d')!.drawImage(img, 0, 0, 48, 48);
      mem = putFav(load(), host, c.toDataURL('image/png'));
      save();
    } catch { /* yenilenemedi: eski kayıt kalır */ }
  };
  img.src = src;
}

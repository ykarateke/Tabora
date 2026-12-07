// Link ikonu önbelleği: ilk yüklenen _favicon görseli host başına küçük PNG data URL olarak saklanır; sonraki açılışlarda
// senkron okunur (ağ/tarayıcı IPC beklemeden anında çizilir). Başarısız host'lar 6 saat boyunca tekrar denenmez. Saf mantık + localStorage.
const KEY = 'tabora:fav';
export const FAV_MAX_CHARS = 500_000; // toplam boyut sınırı; aşılırsa en eski kullanılanlar atılır
export const FAIL_MS = 21_600_000; // 6 saat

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

const PNG_RE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

// 48 px PNG (aynı kaynak ya da ImageBitmap olduğu için tuval kirlenmez).
const toPng = (src: CanvasImageSource): string => {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  c.getContext('2d')!.drawImage(src, 0, 0, 48, 48);
  return c.toDataURL('image/png');
};
const store = (host: string, data: string) => { mem = putFav(load(), host, data); save(); };

// Tarayıcının _favicon için döndürdüğü varsayılan yer tutucu (gri küre): ziyaret edilmemiş sitede hata değil başarı gelir.
// Bir kez referans olarak alınır; ona birebir eşit görsel "ikon yok" sayılır (önbelleğe girmez, internet yoluna düşülür).
let phPromise: Promise<string | null> | null = null;
export function placeholderFav(faviconBase: string | null): Promise<string | null> {
  phPromise ??= new Promise((resolve) => {
    if (!faviconBase) return resolve(null);
    const img = new Image();
    img.onload = () => {
      try {
        const ph = toPng(img);
        const m = load();
        for (const [k, e] of Object.entries(m)) if (e.d === ph) delete m[k]; // eski sürümlerin önbelleğe yazdığı küreleri temizle
        save();
        resolve(ph);
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = `${faviconBase}?pageUrl=${encodeURIComponent('https://tabora.invalid/')}&size=64`;
  });
  return phPromise;
}

// Yüklenmiş <img> gerçek bir ikonsa 48 px PNG olarak saklar ve true döner; yer tutucuysa false.
export async function cacheFromImg(url: string, img: HTMLImageElement, faviconBase: string | null, force = false): Promise<boolean> {
  const host = hostOf(url);
  if (!host || !img.naturalWidth) return false;
  try {
    const data = toPng(img);
    if (data === (await placeholderFav(faviconBase))) return false;
    if (force || !load()[host]?.d) store(host, data);
    return true;
  } catch { return true; /* tuval okunamadı: görsel yine de gösterilir, önbelleksiz */ }
}

export function markFavFailed(url: string) {
  const host = hostOf(url);
  if (!host) return;
  mem = putFail(load(), host);
  save();
}

// Eskiyen önbellek kaydını arka planda yeniler (oturum başına host başına bir kez); yeni ikon bir sonraki açılışta gelir.
const refreshing = new Set<string>();
export function refreshFav(url: string, src: string, faviconBase: string | null) {
  const host = hostOf(url);
  if (!host || refreshing.has(host)) return;
  refreshing.add(host);
  const img = new Image();
  img.onload = () => void cacheFromImg(url, img, faviconBase, true);
  img.src = src;
}

// ---- İnternetten eksik ikon (DuckDuckGo): yalnızca host adı gider, her host için bir kez; sonuç önbelleğe alınır ----
let onlineOn = true;
export const setOnlineIcons = (on: boolean) => { onlineOn = on; };
export const onlineEnabled = () => onlineOn;
export const ddgUrl = (host: string) => `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`;
// Yerel ağ adları (router.local, 192.168.x.x, tek etiketli) dışarı gönderilmez.
export const isPublicHost = (h: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) && !/^\d+(\.\d+){3}$/.test(h) && !/\.(local|lan|internal|localhost|home|corp)$/.test(h);

let active = 0;
const waiters: (() => void)[] = [];
const inflight = new Map<string, Promise<string | null | 'direct'>>();
// data: önbelleğe alınan ikon · null: serviste yok · 'direct': fetch yapılamadı (izin/ağ), doğrudan <img> denenebilir.
export function onlineFav(url: string): Promise<string | null | 'direct'> {
  const host = hostOf(url);
  if (!host || !onlineOn || !isPublicHost(host)) return Promise.resolve(null);
  const hit = load()[host];
  if (hit?.d) return Promise.resolve(hit.d);
  let p = inflight.get(host);
  if (!p) {
    p = (async () => {
      if (active >= 6) await new Promise<void>((r) => waiters.push(r));
      active++;
      try {
        const r = await fetch(ddgUrl(host));
        if (!r.ok) { mem = putFail(load(), host); save(); return null; }
        const data = toPng(await createImageBitmap(await r.blob()));
        if (!PNG_RE.test(data)) return null;
        store(host, data);
        return data;
      } catch { return 'direct' as const; }
      finally { active--; waiters.shift()?.(); inflight.delete(host); }
    })();
    inflight.set(host, p);
  }
  return p;
}

// ---- Yedek: kullanılan host'ların ikonları dosyaya girer, içe aktarmada önbelleğe birleşir ----
export function exportFavs(urls: string[]): Record<string, string> {
  const m = load();
  const out: Record<string, string> = {};
  let n = 0;
  for (const u of urls) {
    const h = hostOf(u);
    const d = h && m[h]?.d;
    if (!h || !d || out[h]) continue;
    n += h.length + d.length;
    if (n > FAV_MAX_CHARS) break;
    out[h] = d;
  }
  return out;
}
// Dışarıdan gelen {host: dataURL}: yalnızca küçük PNG'ler kabul edilir.
export function sanitizeFavExport(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  let n = 0;
  for (const [h, d] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof d !== 'string' || h.length > 253 || !/^[a-z0-9.-]+$/.test(h) || !PNG_RE.test(d) || d.length >= 20_000) continue;
    n += h.length + d.length;
    if (n > FAV_MAX_CHARS) break;
    out[h] = d;
  }
  return out;
}
export function importFavs(favs: Record<string, string>) {
  const m = load();
  const now = Date.now();
  for (const [h, e] of Object.entries(m)) if (e.f) delete m[h]; // eski başarısızlıklar yeni PC'de geçerli değil
  for (const [h, d] of Object.entries(favs)) if (!m[h]?.d) m[h] = { d, t: now, c: now };
  mem = prune(m);
  save();
}
export function clearFavs() { mem = {}; try { localStorage.removeItem(KEY); } catch { /* yoksay */ } }

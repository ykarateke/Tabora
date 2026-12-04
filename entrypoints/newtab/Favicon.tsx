import { useState } from 'preact/hooks';
import { cacheFromImg, cachedFav, markFavFailed, refreshFav } from '../../src/favcache';
import type { LinkIcon } from '../../src/types';

const hasFaviconApi = (() => {
  try { return !!browser.runtime?.id && !!browser.runtime.getManifest().permissions?.includes('favicon'); } catch { return false; }
})();

// Docs/08 §3: yerel _favicon API (ağ isteği yok). Önce önbellekteki küçük PNG (senkron, anında); yoksa _favicon'dan yüklenir ve
// yüklenince önbelleğe alınır (sonraki açılışta anında gelir). Başarısızsa harf avatarı. Özel ikon: paket ikonu (tek renk) ya da görsel.
export function Favicon({ url, title, icon }: { url: string; title: string; icon?: LinkIcon }) {
  const [failed, setFailed] = useState(() => cachedFav(url).failed);
  if (icon?.type === 'icon') return <span class="fav mask" style={{ '--mask': `url("${icon.value}")` }} aria-hidden="true" />;
  if (icon?.type === 'image') return <img class="fav" src={icon.value} alt="" />;
  const letter = <span class="fav letter" aria-hidden="true">{(title[0] ?? '?').toUpperCase()}</span>;
  // `_favicon` yalnızca `favicon` izni olan Chromium sürümlerinde var; yoksa (Firefox) istek atmadan harf avatarı.
  if (!hasFaviconApi || failed) return letter;
  const hit = cachedFav(url);
  const src = `${browser.runtime.getURL('/_favicon/' as never)}?pageUrl=${encodeURIComponent(url)}&size=64`;
  if (hit.data) {
    if (hit.stale) refreshFav(url, src);
    return <img class="fav" src={hit.data} alt="" decoding="async" />;
  }
  return (
    <img
      class="fav"
      src={src}
      alt=""
      decoding="async"
      onLoad={(e) => cacheFromImg(url, e.currentTarget as HTMLImageElement)}
      onError={() => { markFavFailed(url); setFailed(true); }}
    />
  );
}

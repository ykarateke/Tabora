import { useEffect, useState } from 'preact/hooks';
import { cacheFromImg, cachedFav, ddgUrl, hostOf, markFavFailed, onlineEnabled, onlineFav, refreshFav } from '../../src/favcache';
import type { LinkIcon } from '../../src/types';

const faviconBase: string | null = (() => {
  try {
    return browser.runtime?.id && browser.runtime.getManifest().permissions?.includes('favicon') ? browser.runtime.getURL('/_favicon/' as never) : null;
  } catch { return null; }
})();

// Docs/08 §3: sıra = önbellek (senkron, anında) → yerel _favicon (gerçek ikonsa) → internetten (DuckDuckGo, yalnızca host adı; ayarla kapanır) → harf.
// `_favicon` ziyaret edilmemiş sitede yer tutucu döndürür; bu "ikon yok" sayılır, önbelleğe girmez.
type Stage = 'local' | 'online' | 'direct' | 'letter';
export function Favicon({ url, title, icon }: { url: string; title: string; icon?: LinkIcon }) {
  const hit = cachedFav(url);
  const [data, setData] = useState<string | undefined>(hit.data);
  const [stage, setStage] = useState<Stage>(() => hit.data || hit.failed ? 'letter' : faviconBase ? 'local' : 'online');
  const custom = icon?.type === 'icon' || icon?.type === 'image';

  useEffect(() => {
    if (custom || stage !== 'online') return;
    let live = true;
    void onlineFav(url).then((r) => {
      if (!live) return;
      if (r === 'direct') setStage('direct');
      else if (r) setData(r);
      else setStage('letter');
    });
    return () => { live = false; };
  }, [url, stage, custom]);

  if (icon?.type === 'icon') return <span class="fav mask" style={{ '--mask': `url("${icon.value}")` }} aria-hidden="true" />;
  if (icon?.type === 'image') return <img class="fav" src={icon.value} alt="" />;
  const letter = <span class="fav letter" aria-hidden="true">{(title[0] ?? '?').toUpperCase()}</span>;

  if (data) {
    if (hit.stale && faviconBase) refreshFav(url, `${faviconBase}?pageUrl=${encodeURIComponent(url)}&size=64`, faviconBase);
    return <img class="fav" src={data} alt="" decoding="async" />;
  }
  if (stage === 'local' && faviconBase) {
    // Yer tutucu ya da hata: internete (ayar açıksa) geç, yoksa harf. Yer tutucu hata değildir, başarısızlık kaydı tutulmaz.
    const next = () => { if (onlineEnabled() && hostOf(url)) setStage('online'); else setStage('letter'); };
    return (
      <img
        class="fav"
        src={`${faviconBase}?pageUrl=${encodeURIComponent(url)}&size=64`}
        alt=""
        decoding="async"
        onLoad={(e) => { void cacheFromImg(url, e.currentTarget as HTMLImageElement, faviconBase).then((real) => { if (!real) next(); }); }}
        onError={next}
      />
    );
  }
  if (stage === 'direct') {
    const host = hostOf(url);
    if (host) return <img class="fav" src={ddgUrl(host)} alt="" decoding="async" onError={() => { markFavFailed(url); setStage('letter'); }} />;
  }
  return letter;
}

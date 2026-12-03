import { useState } from 'preact/hooks';

// Docs/08 §3: yerel _favicon API (ağ isteği yok); yoksa/başarısızsa harf avatarı.
export function Favicon({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false);
  const hasExt = typeof browser !== 'undefined' && !!browser.runtime?.id;
  if (!hasExt || failed) return <span class="fav letter">{(title[0] ?? '?').toUpperCase()}</span>;
  const src = `${browser.runtime.getURL('/_favicon/' as never)}?pageUrl=${encodeURIComponent(url)}&size=32`;
  return <img class="fav" src={src} alt="" width="18" height="18" onError={() => setFailed(true)} />;
}

import { useState } from 'preact/hooks';
import type { LinkIcon } from '../../src/types';

// Docs/08 §3: yerel _favicon API (ağ isteği yok); yoksa/başarısızsa harf avatarı. Özel ikon: paket ikonu (tek renk) ya da görsel.
export function Favicon({ url, title, icon }: { url: string; title: string; icon?: LinkIcon }) {
  const [failed, setFailed] = useState(false);
  if (icon?.type === 'icon') return <span class="fav mask" style={{ '--mask': `url("${icon.value}")` }} aria-hidden="true" />;
  if (icon?.type === 'image') return <img class="fav" src={icon.value} alt="" />;
  const hasExt = typeof browser !== 'undefined' && !!browser.runtime?.id;
  if (!hasExt || failed) return <span class="fav letter" aria-hidden="true">{(title[0] ?? '?').toUpperCase()}</span>;
  const src = `${browser.runtime.getURL('/_favicon/' as never)}?pageUrl=${encodeURIComponent(url)}&size=64`;
  return <img class="fav" src={src} alt="" onError={() => setFailed(true)} />;
}

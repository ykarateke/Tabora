import { useEffect, useState } from 'preact/hooks';
import { getBlob } from '../../src/blobstore';

// Yüklenen görsel: IndexedDB'den blob URL; yüklenene kadar html[data-bg=image] küçük resmi görünür.
export function Wallpaper({ version, onMissing }: { version: number; onMissing: () => void }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let dead = false;
    let u = '';
    getBlob('wallpaper')
      .then((b) => {
        if (dead) return;
        if (!b) return onMissing();
        u = URL.createObjectURL(b);
        setUrl(u);
      })
      .catch(() => !dead && onMissing());
    return () => {
      dead = true;
      if (u) URL.revokeObjectURL(u);
      setUrl('');
    };
  }, [version]);

  return <div class={url ? 'scene img on' : 'scene img'} style={url ? { backgroundImage: `url("${url}")` } : undefined} aria-hidden="true" />;
}

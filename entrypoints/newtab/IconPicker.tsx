import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

type Pack = typeof import('./icon-pack');
const STEP = 120;

// Arama kutulu ikon seçici: tüm paket ilk açılışta tembel yüklenir.
export function IconPicker({ onPick, onClose }: { onPick: (name: string, dataUrl: string) => void; onClose: () => void }) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [q, setQ] = useState('');
  const [brands, setBrands] = useState(false);
  const [shown, setShown] = useState(STEP);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let dead = false;
    import('./icon-pack').then((m) => !dead && setPack(m)).catch(() => {});
    return () => { dead = true; };
  }, []);
  useEffect(() => {
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc, true); };
  }, []);

  const results = useMemo(() => (pack ? pack.search(q, brands) : []), [pack, q, brands]);

  return (
    <div class="picker" ref={box} role="dialog" aria-label="İkon seç">
      <div class="picker-bar">
        <input class="fi" autofocus value={q} placeholder="İkon ara (ör. github, mail, ev)" aria-label="İkon ara" onInput={(e) => { setQ((e.currentTarget as HTMLInputElement).value); setShown(STEP); }} />
        <div class="seg" role="group" aria-label="Tür">
          <button type="button" class={brands ? '' : 'on'} aria-pressed={!brands} onClick={() => { setBrands(false); setShown(STEP); }}>Tümü</button>
          <button type="button" class={brands ? 'on' : ''} aria-pressed={brands} onClick={() => { setBrands(true); setShown(STEP); }}>Markalar</button>
        </div>
      </div>
      {!pack ? (
        <p class="w-empty" aria-busy="true">Yükleniyor…</p>
      ) : results.length === 0 ? (
        <p class="w-empty">Eşleşen ikon yok.</p>
      ) : (
        <div class="picker-grid" onScroll={(e) => { const el = e.currentTarget as HTMLElement; if (el.scrollTop + el.clientHeight > el.scrollHeight - 80 && shown < results.length) setShown(shown + STEP); }}>
          {results.slice(0, shown).map((n) => (
            <button type="button" key={n} title={n.replace(/^brand-/, '')} aria-label={n} onClick={() => onPick(n, pack.toDataUrl(n))}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pack.innerOf(n) }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

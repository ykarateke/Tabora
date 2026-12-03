import { useEffect, useRef, useState } from 'preact/hooks';
import { buildExport, parseImport } from '../../src/backup';
import { PALETTES } from '../../src/palettes';
import { ENGINES, type EngineId, type Settings as S, type ThemePref } from '../../src/settings';
import type { Page } from '../../src/types';

interface Props {
  settings: S;
  pages: Page[];
  onChange: (patch: Partial<S>) => void;
  onImport: (pages: Page[], settings: S) => void;
  onClose: () => void;
}

const THEMES: [ThemePref, string][] = [['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']];

export function Settings({ settings, pages, onChange, onImport, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    box.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);

  const exportData = () => {
    const url = URL.createObjectURL(new Blob([buildExport(pages, settings)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabora-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Yedek indirildi.');
  };

  const importData = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    const res = parseImport(await f.text());
    if (typeof res === 'string') return setMsg(res);
    const links = res.pages.reduce((n, p) => n + p.groups.reduce((m, g) => m + g.links.length, 0), 0);
    if (!confirm(`Mevcut sayfaların yerine ${res.pages.length} sayfa, ${links} link yüklensin mi? Bu işlem geri alınamaz.`)) return;
    onImport(res.pages, res.settings);
    setMsg('Yedek yüklendi.');
  };

  return (
    <>
      <div class="scrim" onClick={onClose} />
      <div class="drawer" role="dialog" aria-modal="true" aria-label="Ayarlar" tabIndex={-1} ref={box}>
        <header>
          <h2>Ayarlar</h2>
          <button class="x" onClick={onClose} aria-label="Kapat">✕</button>
        </header>

        <section>
          <h3>Arka plan</h3>
          <div class="palettes">
            {PALETTES.map((p) => (
              <button class={p.id === settings.palette ? 'pal on' : 'pal'} aria-pressed={p.id === settings.palette} onClick={() => onChange({ palette: p.id })}>
                <span class="sw" style={{ background: `linear-gradient(135deg, ${p.sky.dayBot}, ${p.sky.dayTop} 46%, ${p.sky.nightBot} 54%, ${p.sky.nightTop})` }}>
                  <i style={{ background: p.light.sun }} />
                </span>
                {p.name}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>Tema</h3>
          <div class="seg" role="group" aria-label="Tema">
            {THEMES.map(([id, name]) => (
              <button class={settings.theme === id ? 'on' : ''} aria-pressed={settings.theme === id} onClick={() => onChange({ theme: id })}>{name}</button>
            ))}
          </div>
          <p class="hint">Otomatik: gündüz açık, gece koyu. Sabit seçersen gökyüzü de hep gündüz ya da hep gece kalır.</p>
        </section>

        <section>
          <label class="row">
            <span>
              <b>Animasyonlu manzara</b>
              <small>Kapalıyken düz renk gösterilir, daha az bellek ve işlemci kullanır.</small>
            </span>
            <input type="checkbox" role="switch" checked={settings.animated} onChange={(e) => onChange({ animated: (e.currentTarget as HTMLInputElement).checked })} />
          </label>
        </section>

        <section>
          <h3>Arama motoru</h3>
          <div class="seg wrap" role="group" aria-label="Arama motoru">
            {(Object.keys(ENGINES) as EngineId[]).map((id) => (
              <button class={settings.engine === id ? 'on' : ''} aria-pressed={settings.engine === id} onClick={() => onChange({ engine: id })}>{ENGINES[id].name}</button>
            ))}
          </div>
        </section>

        <section>
          <h3>Veri</h3>
          <div class="btns">
            <button onClick={exportData}>Yedeği indir</button>
            <button onClick={() => file.current?.click()}>Yedeği yükle</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={importData} />
          </div>
          <p class="hint">Veriler yalnızca bu tarayıcıda durur. Yedek, sayfalarını ve ayarlarını tek dosyada saklar.</p>
          {msg && <p class="msg" role="status">{msg}</p>}
        </section>
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { buildExport, parseImport } from '../../src/backup';
import { PALETTES } from '../../src/palettes';
import { ENGINES, type EngineId, type Settings as S, type ThemePref } from '../../src/settings';
import type { Page } from '../../src/types';
import { Icon } from './Icon';

interface Props {
  settings: S;
  pages: Page[];
  imageMissing: boolean;
  onChange: (patch: Partial<S>) => void;
  onUploadImage: (file: File) => Promise<string | undefined>;
  onRemoveImage: () => void;
  onImport: (pages: Page[], settings: S) => void;
  onClose: () => void;
}

const THEMES: [ThemePref, string][] = [['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']];

export function Settings({ settings, pages, imageMissing, onChange, onImport, onUploadImage, onRemoveImage, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const imgFile = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [imgMsg, setImgMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setImgMsg('');
    setImgMsg((await onUploadImage(f)) ?? '');
    setBusy(false);
  };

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
    const links = res.pages.reduce((n, p) => n + p.items.reduce((m, g) => m + (g.kind === 'group' ? g.links.length : 0), 0), 0);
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
          <button class="x" onClick={onClose} aria-label="Kapat"><Icon name="x" size={16} /></button>
        </header>

        <section>
          <h3>Arka plan</h3>
          <div class="palettes">
            {PALETTES.map((p) => {
              const on = settings.bg === 'palette' && p.id === settings.palette;
              return (
              <button class={on ? 'pal on' : 'pal'} aria-pressed={on} onClick={() => onChange({ palette: p.id, bg: 'palette' })}>
                <span class="sw" style={{ background: `linear-gradient(135deg, ${p.sky.dayBot}, ${p.sky.dayTop} 46%, ${p.sky.nightBot} 54%, ${p.sky.nightTop})` }}>
                  <i style={{ background: p.light.sun }} />
                </span>
                {p.name}
              </button>
              );
            })}
            {settings.imageLook && (
              <button class={settings.bg === 'image' ? 'pal on' : 'pal'} aria-pressed={settings.bg === 'image'} onClick={() => onChange({ bg: 'image' })}>
                <span class="sw" style={{ backgroundImage: settings.imageLook.thumb ? `url("${settings.imageLook.thumb}")` : undefined, backgroundColor: settings.imageLook.avg, backgroundSize: 'cover' }}>
                  <i style={{ background: settings.imageLook.accent }} />
                </span>
                Kendi görselim
              </button>
            )}
          </div>

          <div
            class={drag ? 'drop on' : 'drop'}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); void upload(e.dataTransfer?.files?.[0]); }}
          >
            <div class="btns">
              <button disabled={busy} onClick={() => imgFile.current?.click()}>{settings.imageLook ? 'Görseli değiştir' : 'Görsel yükle'}</button>
              {settings.imageLook && <button disabled={busy} onClick={onRemoveImage}>Kaldır</button>}
              <input ref={imgFile} type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden onChange={(e) => { const i = e.currentTarget as HTMLInputElement; const f = i.files?.[0]; i.value = ''; void upload(f); }} />
            </div>
            <p class="hint">{busy ? 'İşleniyor…' : 'Ya da bir görseli buraya sürükle. Arayüz renkleri görselden türetilir.'}</p>
          </div>
          {(imgMsg || imageMissing) && <p class="msg" role="status">{imgMsg || 'Görsel bulunamadı, tekrar yükle.'}</p>}

          {settings.bg === 'image' && (
            <div class="sliders">
              <label>
                <span>Karartma <b>{Math.round(settings.dim * 100)}%</b></span>
                <input type="range" min="0" max="70" value={Math.round(settings.dim * 100)} onInput={(e) => onChange({ dim: Number((e.currentTarget as HTMLInputElement).value) / 100 })} />
              </label>
              <label>
                <span>Bulanıklık <b>{settings.blur}px</b></span>
                <input type="range" min="0" max="20" value={settings.blur} onInput={(e) => onChange({ blur: Number((e.currentTarget as HTMLInputElement).value) })} />
              </label>
            </div>
          )}
        </section>

        <section>
          <h3>Tema</h3>
          <div class="seg" role="group" aria-label="Tema">
            {THEMES.map(([id, name]) => (
              <button class={settings.theme === id ? 'on' : ''} aria-pressed={settings.theme === id} onClick={() => onChange({ theme: id })}>{name}</button>
            ))}
          </div>
          <p class="hint">Otomatik: gündüz açık, gece koyu (kendi görselinde görselin parlaklığına göre). Sabit seçersen gökyüzü de hep gündüz ya da hep gece kalır.</p>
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
          <h3>Düzen</h3>
          <div class="seg" role="group" aria-label="Düzen">
            <button class={settings.layout === 'free' ? 'on' : ''} aria-pressed={settings.layout === 'free'} onClick={() => onChange({ layout: 'free' })}>Serbest</button>
            <button class={settings.layout === 'auto' ? 'on' : ''} aria-pressed={settings.layout === 'auto'} onClick={() => onChange({ layout: 'auto' })}>Otomatik</button>
          </div>
          <p class="hint">Serbest: kartları sayfada istediğin yere bırak, çakışanlar aşağı itilir. Otomatik: kartlar boşluksuz dizilir, sürükleyince sıraları değişir.</p>
        </section>

        <section>
          <h3>Arama motoru</h3>
          <div class="seg wrap" role="group" aria-label="Arama motoru">
            {(Object.keys(ENGINES) as EngineId[]).map((id) => (
              <button class={settings.engine === id ? 'on' : ''} aria-pressed={settings.engine === id} onClick={() => onChange({ engine: id })}><Icon name={ENGINES[id].icon} size={15} />{ENGINES[id].name}</button>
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
          <p class="hint">Veriler yalnızca bu tarayıcıda durur. Yedek, sayfalarını ve ayarlarını saklar; arka plan görseli yedeğe girmez.</p>
          {msg && <p class="msg" role="status">{msg}</p>}
        </section>
      </div>
    </>
  );
}

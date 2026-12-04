import { useEffect, useRef, useState } from 'preact/hooks';
import { buildExport, parseImport } from '../../src/backup';
import { DEFAULT_CARD, glassContrast, matchPreset, PRESETS, SWATCHES, type CardStyle } from '../../src/cardstyle';
import { DEFAULT_TYPE, TYPE_RANGE, type TypeStyle } from '../../src/typestyle';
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

// Hazır stil önizlemesi: zemin rengi ve saydamlık (renk yoksa açık cam).
const previewFill = (c: CardStyle) => {
  const [r, g, b] = c.color ? [1, 3, 5].map((i) => parseInt(c.color!.slice(i, i + 2), 16)) : [245, 240, 228];
  return `rgba(${r}, ${g}, ${b}, ${c.opacity})`;
};

const THEMES: [ThemePref, string][] = [['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']];

export function Settings({ settings, pages, imageMissing, onChange, onImport, onUploadImage, onRemoveImage, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const imgFile = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [imgMsg, setImgMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  const setType = (patch: Partial<TypeStyle>) => onChange({ type: { ...settings.type, ...patch } });
  const setCard = (patch: Partial<CardStyle>) => onChange({ card: { ...settings.card, ...patch } });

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

        <section class="card-opts">
          <h3>Kartlar</h3>
          <div class="presets" role="group" aria-label="Hazır kart stilleri">
            {PRESETS.map((p) => (
              <button class={matchPreset(settings.card) === p.id ? 'preset on' : 'preset'} aria-pressed={matchPreset(settings.card) === p.id} onClick={() => onChange({ card: p.card })}>
                <span class="pvwrap" aria-hidden="true">
                  <i style={{ background: previewFill(p.card), backdropFilter: `blur(${Math.round(p.card.blur / 3)}px)`, borderRadius: `${Math.round(p.card.radius / 2.5)}px` }} />
                </span>
                {p.name}
              </button>
            ))}
          </div>
          {matchPreset(settings.card) === null && <p class="hint">Özel ayar kullanıyorsun.</p>}

          <div class="sliders">
            <label>
              <span>Saydamlık <b>{Math.round(settings.card.opacity * 100)}%</b></span>
              <input type="range" min="10" max="100" value={Math.round(settings.card.opacity * 100)} aria-label="Kart saydamlığı (düşük = daha saydam)" onInput={(e) => setCard({ opacity: Number((e.currentTarget as HTMLInputElement).value) / 100 })} />
            </label>
            <label>
              <span>Bulanıklık <b>{settings.card.blur}px</b></span>
              <input type="range" min="0" max="40" value={settings.card.blur} aria-label="Arka plan bulanıklığı" onInput={(e) => setCard({ blur: Number((e.currentTarget as HTMLInputElement).value) })} />
            </label>
            <label>
              <span>Köşe <b>{settings.card.radius}px</b></span>
              <input type="range" min="0" max="32" value={settings.card.radius} aria-label="Köşe yuvarlaklığı" onInput={(e) => setCard({ radius: Number((e.currentTarget as HTMLInputElement).value) })} />
            </label>
          </div>

          <p class="hint" style={{ marginBottom: '8px' }}>Yazı</p>
          <div class="sliders">
            {([['titleWeight', 'Başlık kalınlığı', 100, ''], ['titleSize', 'Başlık boyutu', 1, 'px'], ['linkWeight', 'Link kalınlığı', 100, ''], ['linkSize', 'Link boyutu', 1, 'px'], ['gap', 'Satır aralığı', 1, 'px']] as [keyof TypeStyle, string, number, string][]).map(([k, name, step, unit]) => (
              <label>
                <span>{name} <b>{settings.type[k]}{unit}</b></span>
                <input type="range" min={TYPE_RANGE[k][0]} max={TYPE_RANGE[k][1]} step={step} value={settings.type[k]} aria-label={name} onInput={(e) => setType({ [k]: Number((e.currentTarget as HTMLInputElement).value) })} />
              </label>
            ))}
          </div>
          <button class="chip" onClick={() => onChange({ type: DEFAULT_TYPE })}>Yazıyı sıfırla</button>

          <p class="hint" style={{ marginBottom: '8px' }}>Renk</p>
          <div class="swatches" role="group" aria-label="Kart rengi">
            <button class={settings.card.color === null ? 'swatch theme on' : 'swatch theme'} aria-label="Temadan" aria-pressed={settings.card.color === null} title="Temadan" onClick={() => setCard({ color: null })} />
            {SWATCHES.map((s) => (
              <button class={settings.card.color === s.color ? 'swatch on' : 'swatch'} style={{ background: s.color }} aria-label={s.name} aria-pressed={settings.card.color === s.color} title={s.name} onClick={() => setCard({ color: s.color })} />
            ))}
            <input type="color" aria-label="Özel renk seç" value={settings.card.color ?? '#ffffff'} onInput={(e) => setCard({ color: (e.currentTarget as HTMLInputElement).value })} />
          </div>

          <label class="row">
            <span><b>Kenarlık</b></span>
            <input type="checkbox" role="switch" checked={settings.card.border} onChange={(e) => setCard({ border: (e.currentTarget as HTMLInputElement).checked })} />
          </label>
          <label class="row">
            <span><b>Gölge</b></span>
            <input type="checkbox" role="switch" checked={settings.card.shadow} onChange={(e) => setCard({ shadow: (e.currentTarget as HTMLInputElement).checked })} />
          </label>
          {glassContrast() < 3.5 && <p class="msg" role="status">Yazı okunaklı olmayabilir. Saydamlığı azaltmayı dene.</p>}
          {matchPreset(settings.card) !== 'cam' && <button class="link-btn" onClick={() => onChange({ card: DEFAULT_CARD })}>Varsayılana dön</button>}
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

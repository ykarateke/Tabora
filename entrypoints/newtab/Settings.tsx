import { useEffect, useRef, useState } from 'preact/hooks';
import { buildExport, parseImport } from '../../src/backup';
import { DEFAULT_CARD, glassContrast, matchPreset, PRESETS, SWATCHES, type CardStyle } from '../../src/cardstyle';
import { DEFAULT_TYPE, TYPE_RANGE, type TypeStyle } from '../../src/typestyle';
import { PALETTES } from '../../src/palettes';
import { TRASH_DAYS, type TrashEntry } from '../../src/trash';
import { SUPPORT_URL } from '../../src/about';
import { countLinks, parseNetscapeHtml, toGroups, type BNode, type ImportGroup } from '../../src/bookmarks';
import { detectRegion, formatDate, resolveRegion, tempLabel, type Region } from '../../src/region';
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
  onAddImported: (groups: ImportGroup[], target: 'new' | 'current') => void;
  trash: TrashEntry[];
  onRestoreTrash: (id: string) => void;
  onDeleteTrash: (id: string) => void;
  onEmptyTrash: () => void;
  onClose: () => void;
}

// Hazır stil önizlemesi: zemin rengi ve saydamlık (renk yoksa açık cam).
const previewFill = (c: CardStyle) => {
  const [r, g, b] = c.color ? [1, 3, 5].map((i) => parseInt(c.color!.slice(i, i + 2), 16)) : [245, 240, 228];
  return `rgba(${r}, ${g}, ${b}, ${c.opacity})`;
};

type Tab = 'gorunum' | 'kartlar' | 'duzen' | 'bolge' | 'veri' | 'hakkinda';
const TABS: [Tab, string][] = [['gorunum', 'Görünüm'], ['kartlar', 'Kartlar'], ['duzen', 'Düzen ve arama'], ['bolge', 'Bölge ve biçim'], ['veri', 'Veri'], ['hakkinda', 'Hakkında']];
const TAB_KEY = 'tabora:tab';

const THEMES: [ThemePref, string][] = [['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']];

export function Settings({ settings, pages, imageMissing, onChange, onImport, onAddImported, trash, onRestoreTrash, onDeleteTrash, onEmptyTrash, onUploadImage, onRemoveImage, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const imgFile = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [imgMsg, setImgMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [tab, setTabState] = useState<Tab>(() => {
    try { const t = sessionStorage.getItem(TAB_KEY); return TABS.some(([id]) => id === t) ? (t as Tab) : 'gorunum'; } catch { return 'gorunum'; }
  });
  const setTab = (t: Tab) => { setTabState(t); try { sessionStorage.setItem(TAB_KEY, t); } catch {} };
  const [adv, setAdv] = useState(false);
  const bmFile = useRef<HTMLInputElement>(null);
  const [bm, setBm] = useState<{ groups: ImportGroup[]; picked: boolean[]; target: 'new' | 'current' } | null>(null);
  const hasBrowserBookmarks = typeof browser !== 'undefined' && !!browser.permissions && !!browser.runtime?.id;

  // Bölge: otomatikken algılanan değerler gösterilir; bir seçeneğe dokunmak elle moda geçirir.
  const lang = typeof navigator === 'undefined' ? 'tr-TR' : navigator.language;
  const regionView: Region = settings.region.mode === 'auto' ? detectRegion(lang) : settings.region;
  const setRegion = (patch: Partial<Region>) => onChange({ region: { ...regionView, ...patch, mode: 'manual' } });
  const resolved = resolveRegion(settings.region, lang);
  const sample = new Date();
  const version = (typeof browser !== 'undefined' && browser.runtime?.getManifest?.().version) || '—';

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

  const openPreview = (root: BNode) => {
    const groups = toGroups(root);
    if (!groups.length) return setMsg('Aktarılabilecek yer imi bulunamadı (yalnızca http/https adresler alınır).');
    setBm({ groups, picked: groups.map(() => true), target: 'new' });
    setMsg('');
  };
  const importFromBrowser = async () => {
    try {
      // İzin isteği kullanıcı tıklamasının hemen içinde olmalı (önce başka await yok).
      const ok = await browser.permissions.request({ permissions: ['bookmarks'] });
      if (!ok) return setMsg('Yer imlerine erişim izni verilmedi. Dilersen "HTML dosyasından" aktarabilirsin.');
      const tree = await browser.bookmarks.getTree();
      openPreview({ children: (tree[0]?.children ?? []) as BNode[] });
    } catch {
      setMsg('Tarayıcı yer imleri okunamadı. "HTML dosyasından" aktarmayı dene.');
    }
  };
  const importFromHtml = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    openPreview(parseNetscapeHtml(await f.text()));
  };
  const confirmBookmarks = () => {
    if (!bm) return;
    const chosen = bm.groups.filter((_, i) => bm.picked[i]);
    if (!chosen.length) return;
    onAddImported(chosen, bm.target);
    setMsg(`${chosen.length} klasör, ${countLinks(chosen)} link eklendi.`);
    setBm(null);
  };

  return (
    <>
      <div class="scrim" onClick={onClose} />
      <div class="drawer" role="dialog" aria-modal="true" aria-label="Ayarlar" tabIndex={-1} ref={box}>
        <header>
          <h2>Ayarlar</h2>
          <button class="x" onClick={onClose} aria-label="Kapat"><Icon name="x" size={16} /></button>
        </header>
        <div class="sbody">
          <nav class="stabs" role="tablist" aria-orientation="vertical" aria-label="Ayar bölümleri">
            {TABS.map(([id, name]) => (
              <button role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`pane-${id}`} class={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{name}</button>
            ))}
          </nav>
          <div class="spanes">
        <div class="pane" role="tabpanel" id="pane-gorunum" aria-labelledby="tab-gorunum" hidden={tab !== 'gorunum'}>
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
        </div>
        <div class="pane" role="tabpanel" id="pane-kartlar" aria-labelledby="tab-kartlar" hidden={tab !== 'kartlar'}>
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
        </div>
        <div class="pane" role="tabpanel" id="pane-duzen" aria-labelledby="tab-duzen" hidden={tab !== 'duzen'}>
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
        </div>
        <div class="pane" role="tabpanel" id="pane-bolge" aria-labelledby="tab-bolge" hidden={tab !== 'bolge'}>
        <section>
          <h3>Bölge ve biçim</h3>
          <label class="row">
            <span>
              <b>Otomatik algıla</b>
              <small>Saat, tarih, hafta ve sıcaklık birimi tarayıcı dilinden ({lang}) alınır.</small>
            </span>
            <input type="checkbox" role="switch" aria-label="Bölgeyi otomatik algıla" checked={settings.region.mode === 'auto'} onChange={(e) => onChange({ region: { ...regionView, mode: (e.currentTarget as HTMLInputElement).checked ? 'auto' : 'manual' } })} />
          </label>
          <button class="adv" aria-expanded={adv} onClick={() => setAdv(!adv)}>Gelişmiş <Icon name="chevron-down" size={14} /></button>
          {adv && (
            <div class="adv-body">
              <div class="row-seg" role="group" aria-label="Saat biçimi"><span>Saat biçimi</span>
                <div class="seg">
                  <button class={regionView.hour === '24' ? 'on' : ''} aria-pressed={regionView.hour === '24'} onClick={() => setRegion({ hour: '24' })}>24 saat</button>
                  <button class={regionView.hour === '12' ? 'on' : ''} aria-pressed={regionView.hour === '12'} onClick={() => setRegion({ hour: '12' })}>12 saat</button>
                </div></div>
              <div class="row-seg" role="group" aria-label="Tarih biçimi"><span>Tarih biçimi</span>
                <div class="seg">
                  {([['dmy', 'GG/AA/YYYY'], ['mdy', 'AA/GG/YYYY'], ['ymd', 'YYYY-AA-GG']] as const).map(([id, name]) => (
                    <button class={regionView.date === id ? 'on' : ''} aria-pressed={regionView.date === id} onClick={() => setRegion({ date: id })}>{name}</button>
                  ))}
                </div></div>
              <div class="row-seg" role="group" aria-label="Hafta başlangıcı"><span>Hafta başlangıcı</span>
                <div class="seg">
                  <button class={regionView.week === 'mon' ? 'on' : ''} aria-pressed={regionView.week === 'mon'} onClick={() => setRegion({ week: 'mon' })}>Pazartesi</button>
                  <button class={regionView.week === 'sun' ? 'on' : ''} aria-pressed={regionView.week === 'sun'} onClick={() => setRegion({ week: 'sun' })}>Pazar</button>
                </div></div>
              <div class="row-seg" role="group" aria-label="Sıcaklık"><span>Sıcaklık</span>
                <div class="seg">
                  <button class={regionView.unit === 'c' ? 'on' : ''} aria-pressed={regionView.unit === 'c'} onClick={() => setRegion({ unit: 'c' })}>°C</button>
                  <button class={regionView.unit === 'f' ? 'on' : ''} aria-pressed={regionView.unit === 'f'} onClick={() => setRegion({ unit: 'f' })}>°F</button>
                </div></div>
            </div>
          )}
          <p class="hint region-sample" aria-label="Örnek">Örnek: {new Intl.DateTimeFormat(resolved.locale, { hour: '2-digit', minute: '2-digit', hour12: resolved.hour12 }).format(sample)} · {formatDate(sample, resolved.order)} · {tempLabel(4, resolved.unit)}</p>
        </section>
        </div>
        <div class="pane" role="tabpanel" id="pane-veri" aria-labelledby="tab-veri" hidden={tab !== 'veri'}>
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

        <section class="bm-sec">
          <h3>Yer imlerini içe aktar</h3>
          <div class="btns">
            {hasBrowserBookmarks && <button onClick={() => void importFromBrowser()}><Icon name="bookmarks" size={15} /> Tarayıcı yer imlerinden</button>}
            <button onClick={() => bmFile.current?.click()}><Icon name="file-import" size={15} /> HTML dosyasından</button>
            <input ref={bmFile} type="file" accept="text/html,.html,.htm" hidden onChange={(e) => void importFromHtml(e)} />
          </div>
          <p class="hint">Yer imleri klasör klasör gruplara dönüşür. Mevcut verilerin silinmez, yalnızca eklenir. Tarayıcıdan aktarırken yer imlerini okumak için bir kez izin istenir.</p>
          {bm && (
            <div class="bm-preview" role="group" aria-label="İçe aktarılacak klasörler">
              <ul>
                {bm.groups.map((g, i) => (
                  <li>
                    <label>
                      <input type="checkbox" checked={bm.picked[i]} onChange={(e) => setBm({ ...bm, picked: bm.picked.map((v, j) => (j === i ? (e.currentTarget as HTMLInputElement).checked : v)) })} />
                      <Icon name="folder" size={15} /> <span class="bm-t">{g.title}</span> <small>{g.links.length}</small>
                    </label>
                  </li>
                ))}
              </ul>
              <div class="row-seg" role="group" aria-label="Hedef"><span>Nereye eklensin?</span>
                <div class="seg">
                  <button class={bm.target === 'new' ? 'on' : ''} aria-pressed={bm.target === 'new'} onClick={() => setBm({ ...bm, target: 'new' })}>Yeni sayfa</button>
                  <button class={bm.target === 'current' ? 'on' : ''} aria-pressed={bm.target === 'current'} onClick={() => setBm({ ...bm, target: 'current' })}>Bu sayfa</button>
                </div></div>
              <div class="btns">
                <button class="primary" disabled={!bm.picked.some(Boolean)} onClick={confirmBookmarks}>İçe aktar ({countLinks(bm.groups.filter((_, i) => bm.picked[i]))} link)</button>
                <button onClick={() => setBm(null)}>Vazgeç</button>
              </div>
            </div>
          )}
        </section>
        <section class="trash-sec">
          <h3>Çöp kutusu</h3>
          {trash.length === 0 ? (
            <p class="hint">Silinen gruplar, widget'lar, linkler ve sayfalar {TRASH_DAYS} gün burada saklanır. Şu an boş.</p>
          ) : (
            <>
              <ul class="trash-list">
                {trash.map((e) => {
                  const left = Math.max(0, TRASH_DAYS - Math.floor((Date.now() - e.at) / 86_400_000));
                  return (
                    <li>
                      <span class="tk">{({ group: 'Grup', widget: 'Widget', link: 'Link', page: 'Sayfa' } as const)[e.kind]}</span>
                      <span class="tt" title={e.title}>{e.title}</span>
                      <small>{left} gün</small>
                      <button onClick={() => onRestoreTrash(e.id)}>Geri yükle</button>
                      <button class="danger" aria-label={`${e.title} öğesini kalıcı sil`} onClick={() => onDeleteTrash(e.id)}><Icon name="x" size={13} /></button>
                    </li>
                  );
                })}
              </ul>
              <div class="btns"><button onClick={() => confirm('Çöp kutusundaki her şey kalıcı olarak silinsin mi?') && onEmptyTrash()}>Çöpü boşalt</button></div>
            </>
          )}
        </section>
        </div>
        <div class="pane" role="tabpanel" id="pane-hakkinda" aria-labelledby="tab-hakkinda" hidden={tab !== 'hakkinda'}>
        <section>
          <h3>Destek</h3>
          <div class="kv"><span>Sürüm</span><b>{version}</b></div>
          <div class="kv"><span>İletişim</span>{SUPPORT_URL ? <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">Sorun bildir</a> : <b class="soon">Yakında</b>}</div>
          <p class="hint">Veriler yalnızca bu tarayıcıda durur; hesap ya da sunucu yoktur. Hava durumu widget'ı yalnızca sen şehir seçince open-meteo.com'a istek atar.</p>
          <p class="hint">Açık kaynak: Tabler Icons (MIT), Simple Icons (CC0), Three.js (MIT).</p>
        </section>
        </div>
          </div>
        </div>
      </div>
    </>
  );
}

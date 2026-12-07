import { useEffect, useRef, useState } from 'preact/hooks';
import { buildExport, parseImport } from '../../src/backup';
import { clearFavs, exportFavs, importFavs } from '../../src/favcache';
import { DEFAULT_CARD, glassContrast, matchPreset, PRESETS, SWATCHES, type CardStyle } from '../../src/cardstyle';
import { DEFAULT_TYPE, TYPE_RANGE, type TypeStyle } from '../../src/typestyle';
import { PALETTES } from '../../src/palettes';
import { TRASH_DAYS, type TrashEntry } from '../../src/trash';
import { ISSUES_URL, REPO_URL } from '../../src/about';
import { bgBlurLabel, blurLabel, densityLabel, dimLabel, gapLabel, linkSizeLabel, radiusLabel, titleSizeLabel, weightLabel } from '../../src/labels';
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

// Kaydırıcı: değer kelimeyle gösterilir (tam değer ipucunda), uçlar "Az … Çok" gibi etiketlenir.
function Slider(p: { label: string; word: string; exact: string; min: number; max: number; step?: number; value: number; ends: [string, string]; onInput: (v: number) => void }) {
  return (
    <label class="slider" title={p.exact}>
      <span class="sl-top">{p.label} <b>{p.word}</b></span>
      <input type="range" min={p.min} max={p.max} step={p.step ?? 1} value={p.value} aria-label={p.label} aria-valuetext={p.word} onInput={(e) => p.onInput(Number((e.currentTarget as HTMLInputElement).value))} />
      <span class="sl-ends"><i>{p.ends[0]}</i><i>{p.ends[1]}</i></span>
    </label>
  );
}

// Açılır/kapanır anahtar satırı: başlık + kısa açıklama solda, anahtar sağda.
function Toggle(p: { title: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label class="row">
      <span><b>{p.title}</b>{p.hint && <small>{p.hint}</small>}</span>
      <input type="checkbox" role="switch" aria-label={p.label ?? p.title} checked={p.checked} onChange={(e) => p.onChange((e.currentTarget as HTMLInputElement).checked)} />
    </label>
  );
}

// Seçenek grubu (segment): etiket solda, seçenekler sağda.
function Choice<T extends string>(p: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div class="row-seg" role="group" aria-label={p.label}>
      <span>{p.label}</span>
      <div class="seg">
        {p.options.map(([id, name]) => <button class={p.value === id ? 'on' : ''} aria-pressed={p.value === id} onClick={() => p.onChange(id)}>{name}</button>)}
      </div>
    </div>
  );
}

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
    const url = URL.createObjectURL(new Blob([buildExport(pages, settings, exportFavs(pages.flatMap((p) => p.items.flatMap((g) => (g.kind === 'group' ? g.links.filter((l) => !l.icon).map((l) => l.url) : [])))))], { type: 'application/json' }));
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
    importFavs(res.favicons);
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

  const bmCount = bm ? countLinks(bm.groups.filter((_, i) => bm.picked[i])) : 0;
  const dens = Math.round(settings.card.opacity * 100);
  const T = settings.type;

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
                <p class="lead">Hazır bir manzara seç ya da kendi görselini yükle. Arayüz renkleri arka plana uyar.</p>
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
                    <button disabled={busy} onClick={() => imgFile.current?.click()}><Icon name="photo" size={15} />{settings.imageLook ? 'Görseli değiştir' : 'Kendi görselini yükle'}</button>
                    {settings.imageLook && <button disabled={busy} onClick={onRemoveImage}>Görseli kaldır</button>}
                    <input ref={imgFile} type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden onChange={(e) => { const i = e.currentTarget as HTMLInputElement; const f = i.files?.[0]; i.value = ''; void upload(f); }} />
                  </div>
                  <p class="hint">{busy ? 'İşleniyor…' : 'Ya da bir görseli buraya sürükle (PNG, JPEG, WebP, AVIF).'}</p>
                </div>
                {(imgMsg || imageMissing) && <p class="msg" role="status">{imgMsg || 'Görsel bulunamadı, tekrar yükle.'}</p>}

                {settings.bg === 'image' && (
                  <div class="sliders">
                    <Slider label="Karartma" word={dimLabel(Math.round(settings.dim * 100))} exact={`%${Math.round(settings.dim * 100)}`} min={0} max={70} value={Math.round(settings.dim * 100)} ends={['Yok', 'Güçlü']} onInput={(v) => onChange({ dim: v / 100 })} />
                    <Slider label="Görsel bulanıklığı" word={bgBlurLabel(settings.blur)} exact={`${settings.blur} px`} min={0} max={20} value={settings.blur} ends={['Yok', 'Çok']} onInput={(v) => onChange({ blur: v })} />
                  </div>
                )}
              </section>

              <section>
                <h3>Tema</h3>
                <Choice label="Açık / koyu" value={settings.theme} options={THEMES} onChange={(theme) => onChange({ theme })} />
                <p class="hint">Otomatik: gündüz açık, gece koyu. Kendi görselinde görselin parlaklığına bakılır. Açık ya da koyu seçersen manzara hep gündüz ya da hep gece kalır.</p>
              </section>

              <section>
                <Toggle title="Animasyonlu manzara" hint="Kapalıyken düz renk gösterilir; daha az pil ve işlemci kullanır." checked={settings.animated} onChange={(animated) => onChange({ animated })} />
              </section>
            </div>

            <div class="pane" role="tabpanel" id="pane-kartlar" aria-labelledby="tab-kartlar" hidden={tab !== 'kartlar'}>
              <section class="card-opts">
                <h3>Kart stili</h3>
                <p class="lead">Grup ve widget kartlarının görünümü. Her kartın rengini ve yazısını kartın <b>···</b> menüsünden ayrıca değiştirebilirsin.</p>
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
                  <Slider label="Cam yoğunluğu" word={densityLabel(dens)} exact={`%${dens}`} min={10} max={100} value={dens} ends={['Saydam', 'Opak']} onInput={(v) => setCard({ opacity: v / 100 })} />
                  <Slider label="Arka plan bulanıklığı" word={blurLabel(settings.card.blur)} exact={`${settings.card.blur} px`} min={0} max={40} value={settings.card.blur} ends={['Yok', 'Çok']} onInput={(v) => setCard({ blur: v })} />
                  <Slider label="Köşe yuvarlaklığı" word={radiusLabel(settings.card.radius)} exact={`${settings.card.radius} px`} min={0} max={32} value={settings.card.radius} ends={['Keskin', 'Yuvarlak']} onInput={(v) => setCard({ radius: v })} />
                </div>

                <h4>Kart rengi</h4>
                <div class="swatches" role="group" aria-label="Kart rengi">
                  <button class={settings.card.color === null ? 'swatch theme on' : 'swatch theme'} aria-label="Temadan" aria-pressed={settings.card.color === null} title="Temadan" onClick={() => setCard({ color: null })} />
                  {SWATCHES.map((s) => (
                    <button class={settings.card.color === s.color ? 'swatch on' : 'swatch'} style={{ background: s.color }} aria-label={s.name} aria-pressed={settings.card.color === s.color} title={s.name} onClick={() => setCard({ color: s.color })} />
                  ))}
                  <input type="color" aria-label="Özel renk seç" value={settings.card.color ?? '#ffffff'} onInput={(e) => setCard({ color: (e.currentTarget as HTMLInputElement).value })} />
                </div>

                <Toggle title="Kenarlık" hint="Kartın etrafında ince çizgi." checked={settings.card.border} onChange={(border) => setCard({ border })} />
                <Toggle title="Gölge" hint="Kartın altında yumuşak gölge." checked={settings.card.shadow} onChange={(shadow) => setCard({ shadow })} />
                {glassContrast() < 3.5 && <p class="msg" role="status">Yazılar okunmakta zorlanabilir. Cam yoğunluğunu artırmayı dene.</p>}
                {matchPreset(settings.card) !== 'cam' && <button class="link-btn" onClick={() => onChange({ card: DEFAULT_CARD })}>Kart stilini varsayılana döndür</button>}

                <h4>Yazı</h4>
                <div class="sliders">
                  <Slider label="Başlık kalınlığı" word={weightLabel(T.titleWeight)} exact={String(T.titleWeight)} min={TYPE_RANGE.titleWeight[0]} max={TYPE_RANGE.titleWeight[1]} step={100} value={T.titleWeight} ends={['İnce', 'Kalın']} onInput={(v) => setType({ titleWeight: v })} />
                  <Slider label="Başlık boyutu" word={titleSizeLabel(T.titleSize)} exact={`${T.titleSize} px`} min={TYPE_RANGE.titleSize[0]} max={TYPE_RANGE.titleSize[1]} value={T.titleSize} ends={['Küçük', 'Büyük']} onInput={(v) => setType({ titleSize: v })} />
                  <Slider label="Link kalınlığı" word={weightLabel(T.linkWeight)} exact={String(T.linkWeight)} min={TYPE_RANGE.linkWeight[0]} max={TYPE_RANGE.linkWeight[1]} step={100} value={T.linkWeight} ends={['İnce', 'Kalın']} onInput={(v) => setType({ linkWeight: v })} />
                  <Slider label="Link boyutu" word={linkSizeLabel(T.linkSize)} exact={`${T.linkSize} px`} min={TYPE_RANGE.linkSize[0]} max={TYPE_RANGE.linkSize[1]} value={T.linkSize} ends={['Küçük', 'Büyük']} onInput={(v) => setType({ linkSize: v })} />
                  <Slider label="Satır aralığı" word={gapLabel(T.gap)} exact={`${T.gap} px`} min={TYPE_RANGE.gap[0]} max={TYPE_RANGE.gap[1]} value={T.gap} ends={['Sıkı', 'Ferah']} onInput={(v) => setType({ gap: v })} />
                </div>
                <button class="chip" onClick={() => onChange({ type: DEFAULT_TYPE })}>Yazıyı varsayılana döndür</button>
              </section>
            </div>

            <div class="pane" role="tabpanel" id="pane-duzen" aria-labelledby="tab-duzen" hidden={tab !== 'duzen'}>
              <section>
                <h3>Kart düzeni</h3>
                <Choice label="Yerleşim" value={settings.layout} options={[['free', 'Parsel ızgarası'], ['auto', 'Otomatik']]} onChange={(layout) => onChange({ layout })} />
                <p class="hint"><b>Parsel ızgarası:</b> kartlar sabit hücrelere oturur; istediğin yere bırak, kenarından sürükleyip boyutlandır. Hiçbir kart başkasını itmez, kilitli kart yerinden oynamaz. <b>Otomatik:</b> kartlar sırayla dizilir; sürükleyince sıraları değişir.</p>
              </section>

              <section>
                <h3>Arama motoru</h3>
                <p class="lead">Üstteki arama kutusu bu motorla arar.</p>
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
                <p class="lead">Saat, tarih, hafta ve sıcaklık gösterimi (Saat, Takvim, Hava durumu ve Sayaç widget'larında).</p>
                <Toggle title="Otomatik algıla" hint={`Tarayıcı dilinden (${lang}) alınır.`} label="Bölgeyi otomatik algıla" checked={settings.region.mode === 'auto'} onChange={(auto) => onChange({ region: { ...regionView, mode: auto ? 'auto' : 'manual' } })} />
                <button class="adv" aria-expanded={adv} onClick={() => setAdv(!adv)}>Gelişmiş ayarlar <Icon name="chevron-down" size={14} /></button>
                {adv && (
                  <div class="adv-body">
                    <Choice label="Saat biçimi" value={regionView.hour} options={[['24', '24 saat'], ['12', '12 saat']]} onChange={(hour) => setRegion({ hour })} />
                    <Choice label="Tarih biçimi" value={regionView.date} options={[['dmy', 'GG/AA/YYYY'], ['mdy', 'AA/GG/YYYY'], ['ymd', 'YYYY-AA-GG']]} onChange={(date) => setRegion({ date })} />
                    <Choice label="Hafta başlangıcı" value={regionView.week} options={[['mon', 'Pazartesi'], ['sun', 'Pazar']]} onChange={(week) => setRegion({ week })} />
                    <Choice label="Sıcaklık" value={regionView.unit} options={[['c', '°C'], ['f', '°F']]} onChange={(unit) => setRegion({ unit })} />
                  </div>
                )}
                <p class="hint region-sample" aria-label="Örnek">Örnek: {new Intl.DateTimeFormat(resolved.locale, { hour: '2-digit', minute: '2-digit', hour12: resolved.hour12 }).format(sample)} · {formatDate(sample, resolved.order)} · {tempLabel(4, resolved.unit)}</p>
              </section>
            </div>

            <div class="pane" role="tabpanel" id="pane-veri" aria-labelledby="tab-veri" hidden={tab !== 'veri'}>
              <section>
                <h3>Yedek</h3>
                <p class="lead">Sayfalarını, kartlarını ve ayarlarını dosyaya kaydet ya da bir yedekten geri yükle. Arka plan görseli yedeğe girmez.</p>
                <div class="btns">
                  <button onClick={exportData}>Yedeği indir</button>
                  <button onClick={() => file.current?.click()}>Yedeği yükle</button>
                  <input ref={file} type="file" accept="application/json,.json" hidden onChange={importData} />
                </div>
                {msg && <p class="msg" role="status">{msg}</p>}
              </section>

              <section>
                <h3>Link ikonları</h3>
                <Toggle title="Eksik ikonları internetten getir" hint="Tarayıcıda bulunmayan ikonlar (örn. yedeği yeni bir bilgisayara yüklediğinde) DuckDuckGo'dan alınır. Yalnızca site adı gönderilir, adres yolu ya da sayfa gönderilmez; her site için bir kez. Kapalıyken harf gösterilir." checked={settings.onlineIcons} onChange={(onlineIcons) => onChange({ onlineIcons })} />
                <div class="btns">
                  <button onClick={() => { clearFavs(); location.reload(); }}>İkonları yenile</button>
                </div>
              </section>

              <section class="bm-sec">
                <h3>Yer imlerini içe aktar</h3>
                <p class="lead">Her yer imi klasörü bir gruba dönüşür. Mevcut verilerin silinmez, yalnızca eklenir.</p>
                <div class="btns">
                  {hasBrowserBookmarks && <button onClick={() => void importFromBrowser()}><Icon name="bookmarks" size={15} />Tarayıcı yer imlerinden</button>}
                  <button onClick={() => bmFile.current?.click()}><Icon name="file-import" size={15} />HTML dosyasından</button>
                  <input ref={bmFile} type="file" accept="text/html,.html,.htm" hidden onChange={(e) => void importFromHtml(e)} />
                </div>
                <p class="hint">Tarayıcıdan aktarırken yer imlerini okumak için bir kez izin istenir. HTML dosyası için izin gerekmez.</p>
                {bm && (
                  <div class="bm-preview" role="group" aria-label="İçe aktarılacak klasörler">
                    <ul>
                      {bm.groups.map((g, i) => (
                        <li>
                          <label>
                            <input type="checkbox" checked={bm.picked[i]} onChange={(e) => setBm({ ...bm, picked: bm.picked.map((v, j) => (j === i ? (e.currentTarget as HTMLInputElement).checked : v)) })} />
                            <Icon name="folder" size={15} />
                            <span class="bm-t" title={g.title}>{g.title}</span>
                            <small>{g.links.length} link</small>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <Choice label="Nereye eklensin?" value={bm.target} options={[['new', 'Yeni sayfa'], ['current', 'Bu sayfa']]} onChange={(target) => setBm({ ...bm, target })} />
                    <div class="btns">
                      <button class="primary" disabled={!bm.picked.some(Boolean)} onClick={confirmBookmarks}>İçe aktar ({bmCount} link)</button>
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
                    <p class="lead">Silinenler {TRASH_DAYS} gün saklanır; istersen geri getirirsin.</p>
                    <ul class="trash-list">
                      {trash.map((e) => {
                        const left = Math.max(0, TRASH_DAYS - Math.floor((Date.now() - e.at) / 86_400_000));
                        return (
                          <li>
                            <span class="tk">{({ group: 'Grup', widget: 'Widget', link: 'Link', page: 'Sayfa' } as const)[e.kind]}</span>
                            <span class="tt" title={e.title}>{e.title}</span>
                            <small>{left} gün kaldı</small>
                            <button onClick={() => onRestoreTrash(e.id)}>Geri yükle</button>
                            <button class="danger" aria-label={`${e.title} öğesini kalıcı sil`} title="Kalıcı sil" onClick={() => onDeleteTrash(e.id)}><Icon name="x" size={13} /></button>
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
                <h3>Hakkında</h3>
                <div class="kv"><span>Sürüm</span><b>{version}</b></div>
                <div class="kv"><span>Kaynak kodu</span><a href={REPO_URL} target="_blank" rel="noopener noreferrer">github.com/ykarateke/Tabora</a></div>
                <div class="kv"><span>Sorun bildir / öneri</span><a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">GitHub Issues</a></div>
                <p class="hint">Tabora açık kaynaktır. Veriler yalnızca bu tarayıcıda durur; hesap, sunucu ya da izleme yoktur. Dış istekler yalnızca şunlardır: hava durumu widget'ı (şehir seçince open-meteo.com) ve eksik link ikonları (site adı, icons.duckduckgo.com; Veri sekmesinden kapatılır).</p>
                <p class="hint">Kullanılan açık kaynak işler: Tabler Icons (MIT), Simple Icons (CC0), Three.js (MIT).</p>
              </section>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}

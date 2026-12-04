import { useEffect, useRef, useState } from 'preact/hooks';
import { delBlob, putBlob } from '../../src/blobstore';
import { dragging, endDrag, inSecondHalf, startDrag } from '../../src/dnd';
import { moveItem, moveLink, moveLinkToPage, movePage, newGroup, newPage, newWidget, nudge, placeItem, sanitizeLinks } from '../../src/model';
import { countLinks, type ImportGroup } from '../../src/bookmarks';
import { resolveRegion } from '../../src/region';
import { RegionContext } from './useRegion';
import { applyLook, loadMirror, loadSettings, saveSettings, type Settings as S } from '../../src/settings';
import { loadPages, savePages } from '../../src/store';
import { currentHour } from '../../src/time';
import type { GroupItem, Item, Page, Size, WidgetItem, WidgetType } from '../../src/types';
import { processImage } from '../../src/wallpaper';
import { WIDGETS } from '../../src/widgets';
import { FabMenu } from './FabMenu';
import { Icon } from './Icon';
import { Grid } from './Grid';
import { FreeGrid } from './FreeGrid';
import { GroupCard } from './GroupCard';
import { SearchBar } from './SearchBar';
import { Settings } from './Settings';
import { Sky } from './Sky';
import { Toast } from './Toast';
import { Wallpaper } from './Wallpaper';
import { WidgetFrame } from './WidgetFrame';
import { WidgetGallery } from './WidgetGallery';
import { WidgetBody } from './widgets/registry';

interface UndoToast { label: string; snap: Page[]; active: string; key: number }

export function App() {
  const [pages, setPages] = useState<Page[]>([]);
  const [active, setActive] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [settings, setSettings] = useState<S>(loadMirror);
  const [settingsOpen, setSettingsOpen] = useState(() => location.hash === '#ayarlar');
  const [gallery, setGallery] = useState(() => location.hash === '#galeri');
  const [imageVersion, setImageVersion] = useState(0);
  const [imageMissing, setImageMissing] = useState(false);
  const [toast, setToast] = useState<UndoToast | null>(null);
  const [newId, setNewId] = useState<string | null>(null);
  const [renamingPage, setRenamingPage] = useState<string | null>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const tabTimer = useRef(0);
  const [hour, setHour] = useState(currentHour);

  useEffect(() => {
    const id = setInterval(() => { const h = currentHour(); setHour(h); applyLook(settings, h); }, 30_000);
    return () => clearInterval(id);
  }, [settings]);

  useEffect(() => {
    Promise.all([loadPages(), loadSettings()]).then(([p, s]) => {
      setPages(p);
      setActive(p[0]!.id);
      setSettings(s);
      applyLook(s, currentHour());
      setLoaded(true);
    });
  }, []);
  useEffect(() => {
    if (loaded) void savePages(pages);
  }, [pages, loaded]);

  const changeSettings = (patch: Partial<S>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    applyLook(next, currentHour());
    void saveSettings(next);
  };

  // Arka plan veri yüklenmeyi beklemeden çizilir (doğru palet/görsel ilk renderdan itibaren, eski çizim flaşı yok).
  const background =
    settings.bg === 'image' ? (
      <Wallpaper version={imageVersion} onMissing={() => { setImageMissing(true); changeSettings({ bg: 'palette' }); }} />
    ) : (
      <Sky hour={hour} palette={settings.palette} theme={settings.theme} animated={settings.animated} />
    );

  if (!loaded) return <>{background}</>;
  const page = pages.find((p) => p.id === active) ?? pages[0]!;

  // ---- Ayarlar / arka plan görseli ----
  const importAll = (p: Page[], s: S) => {
    setPages(p);
    setActive(p[0]!.id);
    changeSettings(s);
  };
  // Yer imi içe aktarma: yalnızca ekler (yeni sayfa ya da bu sayfa), tek tıkla geri alınır.
  const addImported = (groups: ImportGroup[], target: 'new' | 'current') => {
    const items: Item[] = groups.map((g) => ({ ...newGroup(g.title), links: sanitizeLinks(g.links) })).slice(0, 200);
    const label = `${items.length} klasör, ${countLinks(groups)} link eklendi`;
    if (target === 'new') {
      const np = { ...newPage('Yer imleri'), items };
      withUndo(label, [...pages, np]);
      setActive(np.id);
    } else {
      withUndo(label, pages.map((p) => (p.id === page.id ? { ...p, items: [...p.items, ...items].slice(0, 200) } : p)));
    }
  };
  const uploadImage = async (file: File): Promise<string | undefined> => {
    try {
      const { blob, look } = await processImage(file);
      await putBlob('wallpaper', blob);
      setImageVersion((v) => v + 1);
      setImageMissing(false);
      changeSettings({ bg: 'image', imageLook: look, dim: Math.abs(look.luma - 0.5) > 0.25 ? 0.2 : 0.08 });
    } catch (e) {
      return e instanceof Error ? e.message : 'Görsel yüklenemedi.';
    }
  };
  const removeImage = async () => {
    await delBlob('wallpaper').catch(() => {});
    setImageMissing(false);
    changeSettings({ bg: 'palette', imageLook: null });
  };
  const closeSettings = () => {
    setSettingsOpen(false);
    fab.current?.focus();
  };

  // ---- Sayfa ve öğe işlemleri ----
  const setItems = (fn: (items: Item[]) => Item[]) =>
    setPages(pages.map((p) => (p.id === page.id ? { ...p, items: fn(p.items) } : p)));
  // Geri alınabilir yıkıcı işlem: önce anlık görüntü al, sonra uygula.
  const withUndo = (label: string, next: Page[]) => {
    setToast({ label, snap: pages, active: page.id, key: Date.now() });
    setPages(next);
  };
  const undo = () => {
    if (!toast) return;
    setPages(toast.snap);
    setActive(toast.snap.some((p) => p.id === toast.active) ? toast.active : toast.snap[0]!.id);
    setToast(null);
  };

  const patchItem = <T extends Item>(id: string, patch: Partial<T>, undoLabel?: string) => {
    const next = pages.map((p) => (p.id === page.id ? { ...p, items: p.items.map((it) => (it.id === id ? ({ ...it, ...patch } as Item) : it)) } : p));
    if (undoLabel) withUndo(undoLabel, next);
    else setPages(next);
  };
  const deleteItem = (it: Item) =>
    withUndo(it.kind === 'group' ? 'Grup silindi' : 'Widget silindi', pages.map((p) => (p.id === page.id ? { ...p, items: p.items.filter((x) => x.id !== it.id) } : p)));

  const addGroup = () => {
    const g = newGroup('Yeni grup');
    setNewId(g.id);
    setItems((items) => [...items, g]);
  };
  const addWidget = (type: WidgetType) => {
    setItems((items) => [...items, newWidget(type, WIDGETS[type].size)]);
    setGallery(false);
  };
  const addPage = () => {
    const p = newPage('Yeni sayfa');
    setPages([...pages, p]);
    setActive(p.id);
    setRenamingPage(p.id);
  };
  const deletePage = () => {
    if (pages.length < 2) return;
    const rest = pages.filter((p) => p.id !== page.id);
    withUndo('Sayfa silindi', rest);
    setActive(rest[0]!.id);
  };

  const onMoveItem = (id: string, before: string | null) => setPages(moveItem(pages, id, page.id, before));
  const onMoveLink = (linkId: string, toGroup: string, before: string | null) => setPages(moveLink(pages, linkId, toGroup, before));
  const free = settings.layout === 'free';
  // Serbest düzende kart bir sütun / 40 px kayar; otomatik düzende sırası değişir.
  const nudgeItem = (id: string, axis: 'x' | 'y', dir: -1 | 1) =>
    free
      ? setItems((items) => items.map((it) => (it.id === id && it.col !== undefined && it.y !== undefined ? (axis === 'x' ? { ...it, col: Math.max(0, it.col + dir) } : { ...it, y: Math.max(0, it.y + dir * 40) }) : it)))
      : setItems((items) => nudge(items, id, dir));
  const toEdge = (id: string, end: boolean) =>
    free
      ? setItems((items) => items.map((it) => (it.id === id ? (end ? { ...it, col: undefined, y: undefined, ox: undefined } : { ...it, col: 0, y: 0, ox: undefined }) : it)))
      : setPages(moveItem(pages, id, page.id, end ? null : page.items[0]?.id ?? null));
  const nudgeLink = (g: GroupItem, id: string, dir: -1 | 1) => patchItem<GroupItem>(g.id, { links: nudge(g.links, id, dir) });

  // ---- Sekmelere sürükle-bırak ----
  const tabDragOver = (e: DragEvent, id: string) => {
    const p = dragging();
    if (!p) return;
    e.preventDefault();
    if (p.t !== 'page' && id !== page.id && !tabTimer.current) tabTimer.current = window.setTimeout(() => { setActive(id); tabTimer.current = 0; }, 600);
  };
  const tabDrop = (e: DragEvent, id: string) => {
    const p = dragging();
    if (!p) return;
    e.preventDefault();
    clearTimeout(tabTimer.current);
    tabTimer.current = 0;
    if (p.t === 'page') {
      const idx = pages.findIndex((x) => x.id === id);
      setPages(movePage(pages, p.id, inSecondHalf(e, e.currentTarget as HTMLElement, 'x') ? pages[idx + 1]?.id ?? null : id));
    } else if (p.t === 'link') setPages(moveLinkToPage(pages, p.id, id));
    else setPages(moveItem(pages, p.id, id, null));
    endDrag();
  };

  // Ekleme kartı yalnızca boş sayfada görünür; sonrasında ekleme ☰ menüsünden yapılır.
  const addTile =
    page.items.length === 0 ? (
      <div class="addtile empty">
        <p>Burası boş. Bir grup ekleyip linklerini toplamaya başla ya da bir widget seç.</p>
        <div>
          <button onClick={addGroup}><Icon name="plus" size={14} /> Grup</button>
          <button onClick={() => setGallery(true)}><Icon name="plus" size={14} /> Widget</button>
        </div>
      </div>
    ) : null;

  const renderItem = (it: Item) =>
    it.kind === 'group' ? (
      <GroupCard
        group={it}
        globalType={settings.type}
        autoEdit={it.id === newId}
        onChange={(patch, label) => patchItem<GroupItem>(it.id, patch, label)}
        onDelete={() => deleteItem(it)}
        onMoveLink={onMoveLink}
        onNudgeLink={(id, dir) => nudgeLink(it, id, dir)}
        onNudgeItem={(axis, dir) => nudgeItem(it.id, axis, dir)}
        onFirst={() => toEdge(it.id, false)}
        onLast={() => toEdge(it.id, true)}
      />
    ) : (
      <WidgetFrame
        item={it}
        onSize={(size: Size) => patchItem<WidgetItem>(it.id, { size, span: undefined, w: undefined, ox: undefined })}
        onLock={(locked) => patchItem<WidgetItem>(it.id, { locked: locked ? true : undefined })}
        onPaint={(color, tint) => patchItem<WidgetItem>(it.id, { color, tint })}
        onDelete={() => deleteItem(it)}
        onNudge={(axis, dir) => nudgeItem(it.id, axis, dir)}
        onFirst={() => toEdge(it.id, false)}
        onLast={() => toEdge(it.id, true)}
      >
        <WidgetBody type={it.type} config={it.config} onConfig={(config) => patchItem<WidgetItem>(it.id, { config })} />
      </WidgetFrame>
    );

  return (
    <RegionContext.Provider value={resolveRegion(settings.region, navigator.language)}>
    <>
      {background}
      <main>
        <header class="topbar">
          <div class="pages-zone">
          <nav class="pages" aria-label="Sayfalar">
            {pages.map((p) =>
              renamingPage === p.id ? (
                <input
                  class="tab on rename"
                  autofocus
                  value={p.name}
                  size={Math.max(p.name.length, 4)}
                  aria-label="Sayfa adı"
                  onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
                  onInput={(e) => setPages(pages.map((x) => (x.id === p.id ? { ...x, name: (e.currentTarget as HTMLInputElement).value } : x)))}
                  onBlur={(e) => { if (!(e.currentTarget as HTMLInputElement).value.trim()) setPages(pages.map((x) => (x.id === p.id ? { ...x, name: 'Sayfa' } : x))); setRenamingPage(null); }}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && (e.currentTarget as HTMLInputElement).blur()}
                />
              ) : (
                <button
                  class={p.id === page.id ? 'tab on' : 'tab'}
                  draggable
                  onClick={() => setActive(p.id)}
                  onDblClick={() => { setActive(p.id); setRenamingPage(p.id); }}
                  onDragStart={(e) => startDrag(e, { t: 'page', id: p.id })}
                  onDragEnd={endDrag}
                  onDragOver={(e) => tabDragOver(e, p.id)}
                  onDragLeave={() => { clearTimeout(tabTimer.current); tabTimer.current = 0; }}
                  onDrop={(e) => tabDrop(e, p.id)}
                >
                  {p.name}
                </button>
              ),
            )}
            <button class="tab plus" onClick={addPage} aria-label="Sayfa ekle">+</button>
          </nav>
          </div>
          <SearchBar pages={pages} engine={settings.engine} onEngine={(engine) => changeSettings({ engine })} />
        </header>

        {free ? (
          <FreeGrid
            items={page.items}
            render={renderItem}
            onPlace={(id, col, y, ox) => setPages(placeItem(pages, id, page.id, col, y, ox))}
            onResize={(id, patch) => patchItem(id, patch)}
            onAssign={(items) => setItems(() => items)}
            footer={addTile}
          />
        ) : (
          <Grid
            items={page.items}
            render={renderItem}
            onMoveItem={onMoveItem}
            footer={addTile}
          />
        )}
      </main>

      {toast && <Toast key={toast.key} label={toast.label} onUndo={undo} onClose={() => setToast(null)} />}

      <div class="fabs">
        <FabMenu
          canDeletePage={pages.length > 1}
          onAddGroup={addGroup}
          onAddWidget={() => setGallery(true)}
          onAddPage={addPage}
          onRenamePage={() => setRenamingPage(page.id)}
          onDeletePage={deletePage}
        />
        <button class="fab" ref={fab} onClick={() => setSettingsOpen(true)} aria-label="Ayarlar">
          <Icon name="settings" size={22} />
        </button>
      </div>
      {gallery && <WidgetGallery onAdd={addWidget} onClose={() => setGallery(false)} />}
      {settingsOpen && <Settings settings={settings} pages={pages} imageMissing={imageMissing} onChange={changeSettings} onImport={importAll} onAddImported={addImported} onUploadImage={uploadImage} onRemoveImage={removeImage} onClose={closeSettings} />}
    </>
    </RegionContext.Provider>
  );
}

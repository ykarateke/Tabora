import { useEffect, useRef, useState } from 'preact/hooks';
import { delBlob, putBlob } from '../../src/blobstore';
import { dragging, endDrag, inSecondHalf, startDrag } from '../../src/dnd';
import { addTrash, entryOf, removeTrash, restoreEntry, type TrashEntry } from '../../src/trash';
import { loadPagesMirror, loadTrash, saveTrash } from '../../src/store';
import { moveItem, moveLink, moveLinkToPage, movePage, newGroup, newPage, newWidget, nudge, placeItem, sanitizeLinks, sanitizePages } from '../../src/model';
import { countLinks, type ImportGroup } from '../../src/bookmarks';
import { resolveRegion } from '../../src/region';
import { RegionContext } from './useRegion';
import { setOnlineIcons } from '../../src/favcache';
import { applyLook, loadMirror, loadSettings, saveSettings, type Settings as S } from '../../src/settings';
import { loadPages, savePages } from '../../src/store';
import { currentHour } from '../../src/time';
import type { GroupItem, Item, Link, Page, Size, WidgetItem, WidgetType } from '../../src/types';
import { processImage } from '../../src/wallpaper';
import { WIDGETS } from '../../src/widgets';
import { FabMenu } from './FabMenu';
import { Icon } from './Icon';
import { Grid } from './Grid';
import { FreeGrid, type GridApi } from './FreeGrid';
import { SIZE_W } from '../../src/grid';
import { GroupCard } from './GroupCard';
import { SearchBar } from './SearchBar';
import { Settings } from './Settings';
import { Sky } from './Sky';
import { Toast } from './Toast';
import { Wallpaper } from './Wallpaper';
import { WidgetFrame } from './WidgetFrame';
import { WidgetGallery } from './WidgetGallery';
import { WidgetBody } from './widgets/registry';

interface UndoToast { label: string; snap: Page[]; active: string; key: number; trashId?: string }

export function App() {
  // Senkron ayna varsa kartlar ilk karede çizilir (asenkron depoyu beklemeden); depo cevabı gelince yalnızca farklıysa uygulanır.
  const [boot] = useState(loadPagesMirror);
  const [pages, setPages] = useState<Page[]>(boot ?? []);
  const [active, setActive] = useState(boot?.[0]?.id ?? '');
  const [loaded, setLoaded] = useState(boot !== null);
  const [synced, setSynced] = useState(false); // depodan gerçek okuma bitti: kaydetme/dış değişikliği benimseme ancak sonra
  const [settings, setSettings] = useState<S>(loadMirror);
  const [settingsOpen, setSettingsOpen] = useState(() => location.hash === '#ayarlar');
  const [gallery, setGallery] = useState(() => location.hash === '#galeri');
  const [imageVersion, setImageVersion] = useState(0);
  const [imageMissing, setImageMissing] = useState(false);
  const [toast, setToast] = useState<UndoToast | null>(null);
  const [trash, setTrash] = useState<TrashEntry[]>([]);
  const [newId, setNewId] = useState<string | null>(null);
  const [renamingPage, setRenamingPage] = useState<string | null>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const gridApi = useRef<GridApi | null>(null);
  const tabTimer = useRef(0);
  const [hour, setHour] = useState(currentHour);

  useEffect(() => {
    const id = setInterval(() => { const h = currentHour(); setHour(h); applyLook(settings, h); }, 30_000);
    return () => clearInterval(id);
  }, [settings]);

  // Başka bir bağlam (hızlı kaydet popup'ı) depoyu değiştirirse benimse; yazı yazılırken bekle, kendi yazmamızı yoksay.
  const pagesRef = useRef<Page[]>([]);
  pagesRef.current = pages;
  useEffect(() => {
    if (!synced || typeof browser === 'undefined' || !browser.storage?.onChanged) return;
    const adopt = (raw: unknown, tries = 0) => {
      const next = sanitizePages(raw);
      if (!next.length || JSON.stringify(next) === JSON.stringify(pagesRef.current)) return;
      const el = document.activeElement;
      if (tries < 10 && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) { setTimeout(() => adopt(raw, tries + 1), 600); return; }
      setPages(next);
      setActive((cur) => (next.some((p) => p.id === cur) ? cur : next[0]!.id));
    };
    const onChanged = (changes: Record<string, { newValue?: unknown }>, area: string) => { if (area === 'local' && changes.pages) adopt(changes.pages.newValue); };
    browser.storage.onChanged.addListener(onChanged as never);
    return () => browser.storage.onChanged.removeListener(onChanged as never);
  }, [synced]);

  useEffect(() => {
    Promise.all([loadPages(), loadSettings(), loadTrash()]).then(([p, s, t]) => {
      setTrash(t);
      setPages((cur) => (JSON.stringify(cur) === JSON.stringify(p) ? cur : p));
      setActive((cur) => (p.some((x) => x.id === cur) ? cur : p[0]!.id));
      setSettings((cur) => (JSON.stringify(cur) === JSON.stringify(s) ? cur : s));
      applyLook(s, currentHour());
      setLoaded(true);
      setSynced(true);
    });
  }, []);
  useEffect(() => {
    if (synced) void savePages(pages);
  }, [pages, synced]);

  const changeSettings = (patch: Partial<S>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    applyLook(next, currentHour());
    void saveSettings(next);
  };

  // Arka plan veri yüklenmeyi beklemeden çizilir (doğru palet/görsel ilk renderdan itibaren, eski çizim flaşı yok).
  setOnlineIcons(settings.onlineIcons);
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
  const putTrash = (next: TrashEntry[]) => { setTrash(next); void saveTrash(next); };
  const withUndo = (label: string, next: Page[], entry?: TrashEntry) => {
    if (entry) putTrash(addTrash(trash, entry));
    setToast({ label, snap: pages, active: page.id, key: Date.now(), trashId: entry?.id });
    setPages(next);
  };
  const undo = () => {
    if (!toast) return;
    if (toast.trashId) putTrash(removeTrash(trash, toast.trashId));
    setPages(toast.snap);
    setActive(toast.snap.some((p) => p.id === toast.active) ? toast.active : toast.snap[0]!.id);
    setToast(null);
  };
  const restoreFromTrash = (id: string) => {
    const e = trash.find((x) => x.id === id);
    if (!e) return;
    const r = restoreEntry(pages, e, page.id);
    setPages(r.pages);
    putTrash(removeTrash(trash, id));
    if (e.kind === 'page') setActive(r.pageId);
  };

  const patchItem = <T extends Item>(id: string, patch: Partial<T>, undoLabel?: string) => {
    const next = pages.map((p) => (p.id === page.id ? { ...p, items: p.items.map((it) => (it.id === id ? ({ ...it, ...patch } as Item) : it)) } : p));
    if (undoLabel) withUndo(undoLabel, next);
    else setPages(next);
  };
  const deleteItem = (it: Item) =>
    withUndo(
      it.kind === 'group' ? 'Grup silindi' : 'Widget silindi',
      pages.map((p) => (p.id === page.id ? { ...p, items: p.items.filter((x) => x.id !== it.id) } : p)),
      entryOf(it.kind, it.kind === 'group' ? it.title : WIDGETS[it.type].name, it, { pageId: page.id }),
    );
  const removeLinkFrom = (g: GroupItem, link: Link) =>
    withUndo(
      'Link silindi',
      pages.map((p) => (p.id === page.id ? { ...p, items: p.items.map((x) => (x.id === g.id && x.kind === 'group' ? { ...x, links: x.links.filter((l) => l.id !== link.id) } : x)) } : p)),
      entryOf('link', link.title, link, { pageId: page.id, groupId: g.id }),
    );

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
    withUndo('Sayfa silindi', rest, entryOf('page', page.name, page));
    setActive(rest[0]!.id);
  };

  const onMoveItem = (id: string, before: string | null) => setPages(moveItem(pages, id, page.id, before));
  const onMoveLink = (linkId: string, toGroup: string, before: string | null) => setPages(moveLink(pages, linkId, toGroup, before));
  const free = settings.layout === 'free';
  // Parsel ızgarasında kart bir hücre kayar (yer boşsa); otomatik düzende sırası değişir. Hiçbir kart itilmez.
  const nudgeItem = (id: string, axis: 'x' | 'y', dir: -1 | 1) =>
    free ? gridApi.current?.nudge(id, axis, dir) : setItems((items) => nudge(items, id, dir));
  const toEdge = (id: string, end: boolean) =>
    free ? gridApi.current?.toEdge(id, end) : setPages(moveItem(pages, id, page.id, end ? null : page.items[0]?.id ?? null));
  const setSize = (it: Item, size: Size) =>
    free ? gridApi.current?.setSize(it.id, size) : patchItem(it.id, { size, at: it.at ? { ...it.at, w: SIZE_W[size] } : undefined });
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
        onRemoveLink={(l) => removeLinkFrom(it, l)}
        onMoveLink={onMoveLink}
        onNudgeLink={(id, dir) => nudgeLink(it, id, dir)}
        onNudgeItem={(axis, dir) => nudgeItem(it.id, axis, dir)}
        onSize={(size: Size) => setSize(it, size)}
        onFit={free ? () => gridApi.current?.fit(it.id) : undefined}
        onFirst={() => toEdge(it.id, false)}
        onLast={() => toEdge(it.id, true)}
      />
    ) : (
      <WidgetFrame
        item={it}
        onSize={(size: Size) => setSize(it, size)}
        onFit={free ? () => gridApi.current?.fit(it.id) : undefined}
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
            onPlace={(id, at) => setPages(placeItem(pages, id, page.id, at))}
            apiRef={gridApi}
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
      {settingsOpen && <Settings settings={settings} pages={pages} imageMissing={imageMissing} onChange={changeSettings} onImport={importAll} onAddImported={addImported} trash={trash} onRestoreTrash={restoreFromTrash} onDeleteTrash={(id) => putTrash(removeTrash(trash, id))} onEmptyTrash={() => putTrash([])} onUploadImage={uploadImage} onRemoveImage={removeImage} onClose={closeSettings} />}
    </>
    </RegionContext.Provider>
  );
}

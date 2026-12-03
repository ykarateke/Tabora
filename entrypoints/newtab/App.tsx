import { useEffect, useRef, useState } from 'preact/hooks';
import { loadPages, newPage, savePages } from '../../src/store';
import { normalizeUrl } from '../../src/url';
import type { Group, Link, Page } from '../../src/types';
import { Favicon } from './Favicon';
import { Sky } from './Sky';
import { Wallpaper } from './Wallpaper';
import { delBlob, putBlob } from '../../src/blobstore';
import { processImage } from '../../src/wallpaper';
import { currentHour } from '../../src/time';
import { applyLook, DEFAULTS, loadSettings, saveSettings, type Settings as S } from '../../src/settings';
import { Settings } from './Settings';
import { SearchBar } from './SearchBar';
import { FabMenu } from './FabMenu';

const val = (e: Event) => (e.currentTarget as HTMLInputElement).value;

function Adder({ placeholder, onAdd, id }: { placeholder: string; onAdd: (v: string) => boolean | void; id?: string }) {
  const [v, setV] = useState('');
  return (
    <form
      class="adder"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim() && onAdd(v.trim()) !== false) setV('');
      }}
    >
      <input id={id} value={v} placeholder={placeholder} onInput={(e) => setV(val(e))} onKeyDown={(e) => e.key === 'Escape' && setV('')} />
    </form>
  );
}

export function App() {
  const [pages, setPages] = useState<Page[]>([]);
  const [active, setActive] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [settings, setSettings] = useState<S>(DEFAULTS);
  const [settingsOpen, setSettingsOpen] = useState(() => location.hash === '#ayarlar');
  const fab = useRef<HTMLButtonElement>(null);
  const [imageVersion, setImageVersion] = useState(0);
  const [imageMissing, setImageMissing] = useState(false);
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

  if (!loaded) return null;
  const page = pages.find((p) => p.id === active) ?? pages[0]!;
  const empty = page.groups.length === 0;
  const edit = editing || empty;

  const changeSettings = (patch: Partial<S>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    applyLook(next, currentHour());
    void saveSettings(next);
  };
  const importAll = (p: Page[], s: S) => {
    setPages(p);
    setActive(p[0]!.id);
    changeSettings(s);
  };
  // Hata metni döner (Türkçe), başarıda undefined.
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

  const patchPage = (fn: (p: Page) => Page) => setPages(pages.map((p) => (p.id === page.id ? fn(p) : p)));
  const patchGroup = (gid: string, fn: (g: Group) => Group) =>
    patchPage((p) => ({ ...p, groups: p.groups.map((g) => (g.id === gid ? fn(g) : g)) }));
  const patchLink = (g: Group, id: string, fn: (l: Link) => Link) =>
    patchGroup(g.id, (x) => ({ ...x, links: x.links.map((l) => (l.id === id ? fn(l) : l)) }));

  const addPage = () => {
    const p = newPage('Yeni sayfa');
    setPages([...pages, p]);
    setActive(p.id);
    setEditing(true);
  };
  const deletePage = () => {
    if (pages.length < 2 || !confirm(`"${page.name}" sayfası silinsin mi?`)) return;
    const rest = pages.filter((p) => p.id !== page.id);
    setPages(rest);
    setActive(rest[0]!.id);
  };
  const addGroup = (title: string) =>
    patchPage((p) => ({ ...p, groups: [...p.groups, { id: crypto.randomUUID(), title, links: [] }] }));
  const deleteGroup = (g: Group) =>
    confirm(`"${g.title}" grubu ve içindeki linkler silinsin mi?`) &&
    patchPage((p) => ({ ...p, groups: p.groups.filter((x) => x.id !== g.id) }));
  const addLink = (g: Group, raw: string) => {
    const url = normalizeUrl(raw);
    if (!url) return false;
    patchGroup(g.id, (x) => ({
      ...x,
      links: [...x.links, { id: crypto.randomUUID(), title: new URL(url).hostname.replace(/^www\./, ''), url }],
    }));
  };

  const startAddGroup = () => {
    setEditing(true);
    setTimeout(() => document.getElementById('new-group')?.focus(), 60);
  };

  return (
    <>
      {settings.bg === 'image' ? (
        <Wallpaper version={imageVersion} onMissing={() => { setImageMissing(true); changeSettings({ bg: 'palette' }); }} />
      ) : (
        <Sky hour={hour} palette={settings.palette} theme={settings.theme} animated={settings.animated} />
      )}
      <main>
        <header class="topbar">
          <nav class="pages" aria-label="Sayfalar">
            {pages.map((p) =>
              p.id === page.id && edit ? (
                <input
                  class="tab on rename"
                  value={p.name}
                  size={Math.max(p.name.length, 4)}
                  onInput={(e) => patchPage((x) => ({ ...x, name: val(e) }))}
                  aria-label="Sayfa adı"
                />
              ) : (
                <button class={p.id === page.id ? 'tab on' : 'tab'} onClick={() => setActive(p.id)}>{p.name}</button>
              ),
            )}
            <button class="tab plus" onClick={addPage} aria-label="Sayfa ekle">+</button>
          </nav>
          <SearchBar pages={pages} engine={settings.engine} onEngine={(engine) => changeSettings({ engine })} />
        </header>

        <section class="groups">
          {page.groups.map((g) => (
            <article class="card">
              <header>
                {edit ? (
                  <input class="title" value={g.title} onInput={(e) => patchGroup(g.id, (x) => ({ ...x, title: val(e) }))} aria-label="Grup adı" />
                ) : (
                  <h2>{g.title}</h2>
                )}
                {edit && <button class="x" onClick={() => deleteGroup(g)} aria-label="Grubu sil">✕</button>}
              </header>
              <ul>
                {g.links.map((l) => (
                  <li>
                    {edit ? (
                      <div class="link-edit">
                        <input value={l.title} onInput={(e) => patchLink(g, l.id, (k) => ({ ...k, title: val(e) }))} aria-label="Link başlığı" />
                        <input
                          class="url"
                          value={l.url}
                          aria-label="Link adresi"
                          onChange={(e) => {
                            const u = normalizeUrl(val(e));
                            if (u) patchLink(g, l.id, (k) => ({ ...k, url: u }));
                            else (e.currentTarget as HTMLInputElement).value = l.url;
                          }}
                        />
                        <button class="x" onClick={() => patchGroup(g.id, (x) => ({ ...x, links: x.links.filter((k) => k.id !== l.id) }))} aria-label="Linki sil">✕</button>
                      </div>
                    ) : (
                      <a href={l.url}>
                        <Favicon url={l.url} title={l.title} />
                        <span>{l.title}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              {edit && <Adder placeholder="Link yapıştır, Enter" onAdd={(v) => addLink(g, v)} />}
            </article>
          ))}
          {edit && (
            <article class="card ghost">
              <Adder id="new-group" placeholder={empty ? 'İlk grubunu adlandır, Enter' : 'Yeni grup adı, Enter'} onAdd={addGroup} />
            </article>
          )}
        </section>
      </main>
      <div class="fabs">
        <FabMenu editing={editing} canDeletePage={pages.length > 1} onToggleEdit={() => setEditing(!editing)} onAddGroup={startAddGroup} onAddPage={addPage} onDeletePage={deletePage} />
        <button class="fab" ref={fab} onClick={() => setSettingsOpen(true)} aria-label="Ayarlar">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3.2" />
          <path d="M19.4 14.9a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.2.62.8 1.03 1.56 1.03H21a2 2 0 1 1 0 4h-.09c-.76 0-1.36.41-1.51.87z" />
        </svg>
        </button>
      </div>
      {settingsOpen && <Settings settings={settings} pages={pages} imageMissing={imageMissing} onChange={changeSettings} onImport={importAll} onUploadImage={uploadImage} onRemoveImage={removeImage} onClose={closeSettings} />}
    </>
  );
}

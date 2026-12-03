import { useEffect, useState } from 'preact/hooks';
import { loadPages, newPage, savePages } from '../../src/store';
import { normalizeUrl } from '../../src/url';
import type { Group, Page } from '../../src/types';

const SEARCH_URL = 'https://www.google.com/search?q=';

export function App() {
  const [pages, setPages] = useState<Page[]>([]);
  const [active, setActive] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadPages().then((p) => {
      setPages(p);
      setActive(p[0]!.id);
      setLoaded(true);
    });
  }, []);
  useEffect(() => {
    if (loaded) void savePages(pages);
  }, [pages, loaded]);

  if (!loaded) return null;
  const page = pages.find((p) => p.id === active) ?? pages[0]!;

  const patchPage = (fn: (p: Page) => Page) =>
    setPages(pages.map((p) => (p.id === page.id ? fn(p) : p)));
  const patchGroup = (gid: string, fn: (g: Group) => Group) =>
    patchPage((p) => ({ ...p, groups: p.groups.map((g) => (g.id === gid ? fn(g) : g)) }));

  const addPage = () => {
    const name = prompt('Sayfa adı')?.trim();
    if (!name) return;
    const p = newPage(name);
    setPages([...pages, p]);
    setActive(p.id);
  };
  const renamePage = () => {
    const name = prompt('Sayfa adı', page.name)?.trim();
    if (name) patchPage((p) => ({ ...p, name }));
  };
  const deletePage = () => {
    if (pages.length < 2 || !confirm(`"${page.name}" sayfası silinsin mi?`)) return;
    const rest = pages.filter((p) => p.id !== page.id);
    setPages(rest);
    setActive(rest[0]!.id);
  };
  const addGroup = () => {
    const title = prompt('Grup adı')?.trim();
    if (title) patchPage((p) => ({ ...p, groups: [...p.groups, { id: crypto.randomUUID(), title, links: [] }] }));
  };
  const renameGroup = (g: Group) => {
    const title = prompt('Grup adı', g.title)?.trim();
    if (title) patchGroup(g.id, (x) => ({ ...x, title }));
  };
  const deleteGroup = (g: Group) => {
    if (confirm(`"${g.title}" grubu ve içindeki linkler silinsin mi?`))
      patchPage((p) => ({ ...p, groups: p.groups.filter((x) => x.id !== g.id) }));
  };
  const addLink = (g: Group) => {
    const url = normalizeUrl(prompt('URL') ?? '');
    if (!url) return alert('Geçerli bir http/https adresi gir.');
    const title = prompt('Başlık', new URL(url).hostname)?.trim() || new URL(url).hostname;
    patchGroup(g.id, (x) => ({ ...x, links: [...x.links, { id: crypto.randomUUID(), title, url }] }));
  };
  const editLink = (g: Group, id: string) => {
    const l = g.links.find((x) => x.id === id)!;
    const url = normalizeUrl(prompt('URL', l.url) ?? '');
    if (!url) return alert('Geçerli bir http/https adresi gir.');
    const title = prompt('Başlık', l.title)?.trim() || l.title;
    patchGroup(g.id, (x) => ({ ...x, links: x.links.map((k) => (k.id === id ? { ...k, title, url } : k)) }));
  };
  const deleteLink = (g: Group, id: string) =>
    patchGroup(g.id, (x) => ({ ...x, links: x.links.filter((k) => k.id !== id) }));

  const search = (e: Event) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget as HTMLFormElement).get('q') ?? '').trim();
    if (q) location.href = SEARCH_URL + encodeURIComponent(q);
  };

  return (
    <main>
      <nav class="tabs">
        {pages.map((p) => (
          <button class={p.id === page.id ? 'on' : ''} onClick={() => setActive(p.id)}>{p.name}</button>
        ))}
        <button onClick={addPage} aria-label="Sayfa ekle">+</button>
        <span class="tools">
          <button onClick={renamePage}>Yeniden adlandır</button>
          {pages.length > 1 && <button onClick={deletePage}>Sayfayı sil</button>}
        </span>
      </nav>
      <form class="search" onSubmit={search}>
        <input name="q" placeholder="Ara…" autocomplete="off" />
      </form>
      <section class="groups">
        {page.groups.map((g) => (
          <article class="card">
            <header>
              <h2>{g.title}</h2>
              <span class="tools">
                <button onClick={() => renameGroup(g)} aria-label="Grubu yeniden adlandır">✎</button>
                <button onClick={() => deleteGroup(g)} aria-label="Grubu sil">🗑</button>
              </span>
            </header>
            <ul>
              {g.links.map((l) => (
                <li>
                  <a href={l.url}>{l.title}</a>
                  <span class="tools">
                    <button onClick={() => editLink(g, l.id)} aria-label="Linki düzenle">✎</button>
                    <button onClick={() => deleteLink(g, l.id)} aria-label="Linki sil">✕</button>
                  </span>
                </li>
              ))}
            </ul>
            <button class="add" onClick={() => addLink(g)}>+ Link ekle</button>
          </article>
        ))}
        <button class="add card" onClick={addGroup}>+ Grup ekle</button>
      </section>
      {page.groups.length === 0 && <p class="empty">Burası boş. İlk grubunu ekleyerek başla.</p>}
    </main>
  );
}

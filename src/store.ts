import type { Page } from './types';

const KEY = 'pages';

export const newPage = (name: string): Page => ({ id: crypto.randomUUID(), name, groups: [] });

// shortcut: storage.local (10 MB), IndexedDB'ye geçiş Faz 1'de (Docs/05); çoklu sekme senkronu yok.
// Eklenti dışında (önizleme) localStorage'a düşer.
const ext = () => (typeof browser !== 'undefined' && browser.storage?.local ? browser.storage.local : null);

export async function loadPages(): Promise<Page[]> {
  const s = ext();
  const pages = s
    ? ((await s.get(KEY))[KEY] as Page[] | undefined)
    : (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Page[] | null);
  return pages?.length ? pages : [newPage('Anasayfa')];
}

export async function savePages(pages: Page[]) {
  const s = ext();
  if (s) await s.set({ [KEY]: pages });
  else localStorage.setItem(KEY, JSON.stringify(pages));
}

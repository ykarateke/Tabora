import type { Page } from './types';

const KEY = 'pages';

// Docs/05: her zaman en az bir sayfa var; ilk açılışta boş "Anasayfa".
export const newPage = (name: string): Page => ({ id: crypto.randomUUID(), name, groups: [] });

// shortcut: storage.local (10 MB), IndexedDB'ye geçiş Faz 1'de (Docs/05); çoklu sekme senkronu yok.
export async function loadPages(): Promise<Page[]> {
  const r = await browser.storage.local.get(KEY);
  const pages = r[KEY] as Page[] | undefined;
  return pages?.length ? pages : [newPage('Anasayfa')];
}

export const savePages = (pages: Page[]) => browser.storage.local.set({ [KEY]: pages });

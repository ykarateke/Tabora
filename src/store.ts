import type { Page } from './types';

export const newPage = (name: string): Page => ({ id: crypto.randomUUID(), name, groups: [] });

// shortcut: storage.local (10 MB), IndexedDB'ye geçiş Faz 1'de (Docs/05); çoklu sekme senkronu yok.
// Eklenti dışında (önizleme) localStorage'a düşer.
const ext = () => (typeof browser !== 'undefined' && browser.storage?.local ? browser.storage.local : null);

export async function read<T>(key: string): Promise<T | undefined> {
  const s = ext();
  if (s) return (await s.get(key))[key] as T | undefined;
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : undefined;
}

export async function write(key: string, value: unknown) {
  const s = ext();
  if (s) await s.set({ [key]: value });
  else localStorage.setItem(key, JSON.stringify(value));
}

// Docs/05: her zaman en az bir sayfa var; ilk açılışta boş "Anasayfa".
export async function loadPages(): Promise<Page[]> {
  const pages = await read<Page[]>('pages');
  return pages?.length ? pages : [newPage('Anasayfa')];
}

export const savePages = (pages: Page[]) => write('pages', pages);

import { isLegacy, newPage, sanitizePages } from './model';
import { pruneTrash, sanitizeTrash, type TrashEntry } from './trash';
import type { Page } from './types';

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

// Docs/05: her zaman en az bir sayfa var. Eski veri (groups) bir kez yedeklenip items'a çevrilir.
export async function loadPages(): Promise<Page[]> {
  const raw = await read<unknown>('pages');
  if (isLegacy(raw) && (await read('pages:v1-yedek')) === undefined) await write('pages:v1-yedek', raw);
  const pages = sanitizePages(raw);
  return pages.length ? pages : [newPage('Anasayfa')];
}

export const savePages = (pages: Page[]) => write('pages', pages);

// Çöp kutusu (Docs/06 §23): ayrı anahtar, açılışta budanır.
export const loadTrash = async (): Promise<TrashEntry[]> => pruneTrash(sanitizeTrash(await read<unknown>('trash:v1')));
export const saveTrash = (t: TrashEntry[]) => write('trash:v1', t);

// Çöp kutusu: silinen grup, widget, link ve sayfalar 30 gün saklanır (en çok 100 kayıt). Saf mantık; depolama store.ts'te.
import { newGroup, sanitizeLinks, sanitizePages, uid } from './model';
import type { GroupItem, Item, Link, Page } from './types';

export type TrashKind = 'group' | 'widget' | 'link' | 'page';
export interface TrashEntry { id: string; kind: TrashKind; at: number; title: string; data: Item | Link | Page; from?: { pageId?: string; groupId?: string } }

export const TRASH_DAYS = 30;
export const TRASH_MAX = 100;
const DAY = 86_400_000;

const str = (v: unknown, max = 120) => (typeof v === 'string' ? v.slice(0, max) : '');

// Depodan gelen veriyi doğrula: bozuk kayıtlar atılır, içerik model doğrulayıcılarından geçer.
export function sanitizeTrash(raw: unknown): TrashEntry[] {
  return (Array.isArray(raw) ? raw : []).flatMap((e: any): TrashEntry[] => {
    if (!e || typeof e !== 'object' || !['group', 'widget', 'link', 'page'].includes(e.kind) || typeof e.at !== 'number' || !Number.isFinite(e.at)) return [];
    let data: TrashEntry['data'] | undefined;
    if (e.kind === 'link') data = sanitizeLinks([e.data])[0];
    else if (e.kind === 'page') data = sanitizePages([e.data])[0];
    else data = sanitizePages([{ id: 't', name: 't', items: [e.data] }])[0]?.items[0];
    if (!data || (e.kind === 'group' && (data as Item).kind !== 'group') || (e.kind === 'widget' && (data as Item).kind !== 'widget')) return [];
    const from = e.from && typeof e.from === 'object' ? { pageId: str(e.from.pageId, 64) || undefined, groupId: str(e.from.groupId, 64) || undefined } : undefined;
    return [{ id: str(e.id, 64) || uid(), kind: e.kind, at: e.at, title: str(e.title) || 'Adsız', data, ...(from ? { from } : {}) }];
  });
}

// Süresi dolanları ve fazlayı atar (en yeni önce).
export const pruneTrash = (list: TrashEntry[], now = Date.now()): TrashEntry[] =>
  list.filter((e) => now - e.at < TRASH_DAYS * DAY).sort((a, b) => b.at - a.at).slice(0, TRASH_MAX);

export const addTrash = (list: TrashEntry[], entry: TrashEntry, now = Date.now()): TrashEntry[] => pruneTrash([entry, ...list.filter((e) => e.id !== entry.id)], now);
export const removeTrash = (list: TrashEntry[], id: string) => list.filter((e) => e.id !== id);

export const entryOf = (kind: TrashKind, title: string, data: TrashEntry['data'], from?: TrashEntry['from'], now = Date.now()): TrashEntry =>
  ({ id: uid(), kind, at: now, title, data, ...(from ? { from } : {}) });

// Geri yükle: öğe/sayfa eklenir (id çakışırsa yenilenir, konum atılır -> ilk boş yere yerleşir); link özgün grubuna, yoksa "Gelenler"e.
export function restoreEntry(pages: Page[], e: TrashEntry, fallbackPageId: string): { pages: Page[]; pageId: string } {
  const exists = (id?: string) => !!id && pages.some((p) => p.id === id);
  const ids = new Set(pages.flatMap((p) => [p.id, ...p.items.map((i) => i.id)]));
  const fresh = (id: string) => (ids.has(id) ? uid() : id);

  if (e.kind === 'page') {
    const pg = e.data as Page;
    const pid = fresh(pg.id);
    return { pages: [...pages, { ...pg, id: pid, items: pg.items.map((i) => ({ ...i, id: fresh(i.id) })) }], pageId: pid };
  }
  const pageId = exists(e.from?.pageId) ? e.from!.pageId! : exists(fallbackPageId) ? fallbackPageId : pages[0]!.id;
  if (e.kind === 'link') {
    const link = { ...(e.data as Link), id: uid() };
    const owner = pages.find((p) => p.items.some((i) => i.kind === 'group' && i.id === e.from?.groupId));
    if (owner) return { pages: pages.map((p) => (p.id === owner.id ? { ...p, items: p.items.map((i) => (i.kind === 'group' && i.id === e.from!.groupId ? { ...i, links: [...i.links, link] } : i)) } : p)), pageId: owner.id };
    const inbox = pages.find((p) => p.id === pageId)!.items.find((i): i is GroupItem => i.kind === 'group' && i.title === 'Gelenler') ?? { ...newGroup('Gelenler') };
    const added: GroupItem = { ...inbox, links: [...inbox.links, link] };
    return { pages: pages.map((p) => (p.id === pageId ? { ...p, items: p.items.some((i) => i.id === inbox.id) ? p.items.map((i) => (i.id === inbox.id ? added : i)) : [...p.items, added] } : p)), pageId };
  }
  const it = { ...(e.data as Item), id: fresh((e.data as Item).id), at: undefined };
  return { pages: pages.map((p) => (p.id === pageId ? { ...p, items: [...p.items, it] } : p)), pageId };
}

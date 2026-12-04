// Hızlı kaydet (araç çubuğu popup'ı): açık sekmeyi seçilen sayfa/gruba ekler. Saf mantık; depolama arayüzde.
import { newGroup, sanitizeLinks } from './model';
import type { GroupItem, Page } from './types';

export interface SaveTarget { pageId: string; groupId?: string; newGroup?: string }
export type SaveResult = { pages: Page[]; pageId: string; groupTitle: string } | { error: string };

export const isSavable = (url: unknown): url is string => typeof url === 'string' && /^https?:\/\//i.test(url.trim());

export function quickSave(pages: Page[], target: SaveTarget, tab: { title?: string; url?: string }): SaveResult {
  if (!isSavable(tab.url)) return { error: 'Bu sekme kaydedilemez (yalnızca http/https adresleri).' };
  const page = pages.find((p) => p.id === target.pageId) ?? pages[0];
  if (!page) return { error: 'Sayfa bulunamadı.' };
  const link = sanitizeLinks([{ title: (tab.title ?? '').trim(), url: tab.url }])[0];
  if (!link) return { error: 'Adres geçersiz.' };

  const existing = target.groupId ? page.items.find((i): i is GroupItem => i.kind === 'group' && i.id === target.groupId) : undefined;
  const name = target.newGroup?.trim().slice(0, 80);
  const group = existing ?? (name ? { ...newGroup(name) } : page.items.find((i): i is GroupItem => i.kind === 'group' && i.title === 'Gelenler') ?? { ...newGroup('Gelenler') });
  if (group.links.some((l) => l.url === link.url)) return { error: 'Bu link zaten bu grupta.' };
  if (group.links.length >= 500) return { error: 'Bu grup dolu (en çok 500 link).' };

  const next: GroupItem = { ...group, links: [...group.links, link] };
  const has = page.items.some((i) => i.id === group.id);
  const items = has ? page.items.map((i) => (i.id === group.id ? next : i)) : [...page.items, next];
  return { pages: pages.map((p) => (p.id === page.id ? { ...p, items } : p)), pageId: page.id, groupTitle: next.title };
}

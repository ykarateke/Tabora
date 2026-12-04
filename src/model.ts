import { normalizeUrl } from './url';
import { defaultConfig, sanitizeConfig, WIDGET_TYPES } from './widgets';
import { isHexColor } from './cardstyle';
import { sanitizeTypePartial, type TypeStyle } from './typestyle';
import { GAP, ROW, SIZE_W } from './grid';
import type { At, GroupItem, Item, Link, LinkIcon, Page, Size, WidgetType } from './types';

export const uid = () => crypto.randomUUID();

export const newGroup = (title: string): GroupItem => ({ kind: 'group', id: uid(), size: 'S', title, view: 'list', links: [] });
export const newWidget = (type: WidgetType, size: Size) => ({ kind: 'widget' as const, id: uid(), size, type, config: defaultConfig(type) });
export const newPage = (name: string): Page => ({ id: uid(), name, items: [] });

// ---- Doğrulama / migrasyon (storage, içe aktarma ve eski veri) ----
const str = (v: unknown, fb: string, max = 300) => (typeof v === 'string' && v.trim() ? v.slice(0, max) : fb);
const id = (v: unknown) => (typeof v === 'string' && v && v.length < 80 ? v : uid());
const SIZES: Size[] = ['S', 'M', 'L'];

function sanitizeIcon(raw: any): LinkIcon | undefined {
  // Betik çalıştırmasın diye yalnızca base64 SVG/raster data URL kabul edilir (SVG <img>/mask olarak çizilir). Eski 'emoji' türü kaldırıldı.
  if (raw?.type === 'icon' && typeof raw.value === 'string' && raw.value.length < 8000 && /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/.test(raw.value))
    return { type: 'icon', value: raw.value, name: typeof raw.name === 'string' ? raw.name.slice(0, 60) : undefined };
  if (raw?.type === 'image' && typeof raw.value === 'string' && raw.value.length < 40_000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(raw.value)) return { type: 'image', value: raw.value };
  return undefined;
}

export function sanitizeLinks(raw: unknown): Link[] {
  return (Array.isArray(raw) ? raw : []).slice(0, 500).flatMap((l: any) => {
    const url = normalizeUrl(typeof l?.url === 'string' ? l.url : '');
    if (!url) return [];
    const link: Link = { id: id(l?.id), title: str(l?.title, new URL(url).hostname.replace(/^www\./, '')), url };
    const desc = str(l?.desc, '', 200);
    if (desc) link.desc = desc;
    const icon = sanitizeIcon(l?.icon);
    if (icon) link.icon = icon;
    return [link];
  });
}

// Hücre doğrulama + eski biçimden göç: eski col*3 (+ox/102), y/(ROW+GAP) (satır), w px/span/size → hücre genişliği.
const int = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) && Math.round(v) >= min && Math.round(v) <= max ? Math.round(v) : null);
function sanitizeAt(it: any, size: Size): { at?: At } {
  const a = it?.at;
  if (a && typeof a === 'object') {
    const c = int(a.c, 0, 63), r = int(a.r, 0, 4000), w = int(a.w, 2, 64), h = a.h === undefined ? undefined : int(a.h, 2, 400);
    if (c !== null && r !== null && w !== null && h !== null) return { at: { c, r, w, ...(h !== undefined ? { h } : {}) } };
  }
  // Eski serbest düzen (col, y px, ox px, w px, span)
  const col = int(it?.col, 0, 11), y = int(it?.y, 0, 20000);
  if (col === null || y === null) return {};
  const ox = int(it?.ox, 0, 2400) ?? 0;
  const w = int(it?.w, 150, 2400) !== null ? Math.max(2, Math.round((it.w + 16) / 102)) : int(it?.span, 1, 8) !== null ? it.span * 3 : SIZE_W[size];
  return { at: { c: col * 3 + Math.round(ox / 102), r: Math.round(y / (ROW + GAP)), w } };
}

function sanitizeLocked(it: any): { locked?: true } {
  return it?.locked === true ? { locked: true } : {};
}

function sanitizePaint(it: any): { color?: string; tint?: 'fill' | 'stripe' | 'both' } {
  if (!isHexColor(it?.color)) return {};
  return { color: it.color.toLowerCase(), tint: it.tint === 'stripe' || it.tint === 'both' ? it.tint : 'fill' };
}

function sanitizeMaxShown(it: any): { maxShown?: number } {
  const n = int(it?.maxShown, 1, 50);
  return n === null ? {} : { maxShown: n };
}

function sanitizeItemType(it: any): { type?: Partial<TypeStyle> } {
  const t = sanitizeTypePartial(it?.type);
  return Object.keys(t).length ? { type: t } : {};
}

function sanitizeItems(raw: unknown): Item[] {
  return (Array.isArray(raw) ? raw : []).slice(0, 200).flatMap((it: any): Item[] => {
    const size: Size = SIZES.includes(it?.size) ? it.size : 'S'; // eski gruplar tek sütun: önceki 5 sütunlu görünüm korunur
    if (it?.kind === 'widget') {
      if (!WIDGET_TYPES.includes(it.type)) return [];
      return [{ kind: 'widget', id: id(it.id), size, type: it.type, config: sanitizeConfig(it.type, it.config), ...sanitizeAt(it, size), ...sanitizePaint(it), ...sanitizeLocked(it) }];
    }
    return [{ kind: 'group', id: id(it?.id), size, title: str(it?.title, 'Grup'), view: it?.view === 'tiles' ? 'tiles' : 'list', links: sanitizeLinks(it?.links), ...sanitizeAt(it, size), ...sanitizePaint(it), ...sanitizeLocked(it), ...sanitizeItemType(it), ...sanitizeMaxShown(it) }];
  });
}

// Eski biçim (Page.groups, formatVersion 1) ve yeni biçim (Page.items) birlikte okunur.
export function sanitizePages(raw: unknown): Page[] {
  return (Array.isArray(raw) ? raw : []).slice(0, 50).map((p: any): Page => ({
    id: id(p?.id),
    name: str(p?.name, 'Sayfa', 80),
    items: sanitizeItems(Array.isArray(p?.items) ? p.items : p?.groups),
  }));
}

export const isLegacy = (raw: unknown) => Array.isArray(raw) && raw.some((p: any) => p && !('items' in p) && 'groups' in p);

// ---- Saf taşıma işlemleri (değişmez veri; yeni dizi döner) ----
const mapPage = (pages: Page[], pid: string, fn: (p: Page) => Page) => pages.map((p) => (p.id === pid ? fn(p) : p));

function insertBefore<T extends { id: string }>(list: T[], item: T, beforeId: string | null): T[] {
  const rest = list.filter((x) => x.id !== item.id);
  const i = beforeId ? rest.findIndex((x) => x.id === beforeId) : -1;
  return i < 0 ? [...rest, item] : [...rest.slice(0, i), item, ...rest.slice(i)];
}

export function findLink(pages: Page[], linkId: string): { link: Link; groupId: string; pageId: string } | null {
  for (const p of pages) for (const it of p.items) if (it.kind === 'group') {
    const link = it.links.find((l) => l.id === linkId);
    if (link) return { link, groupId: it.id, pageId: p.id };
  }
  return null;
}

// Linki herhangi bir gruptan alıp hedef grupta `beforeId`'nin önüne (null = sona) koyar.
export function moveLink(pages: Page[], linkId: string, toGroupId: string, beforeId: string | null): Page[] {
  const found = findLink(pages, linkId);
  if (!found || beforeId === linkId) return pages;
  const { link } = found;
  return pages.map((p) => ({
    ...p,
    items: p.items.map((it) => {
      if (it.kind !== 'group') return it;
      const without = it.links.filter((l) => l.id !== linkId);
      return it.id === toGroupId ? { ...it, links: insertBefore(without, link, beforeId) } : { ...it, links: without };
    }),
  }));
}

// Kartı/widget'ı hedef sayfada `beforeId`'nin önüne (null = sona) taşır; sayfalar arası da olur.
export function moveItem(pages: Page[], itemId: string, toPageId: string, beforeId: string | null): Page[] {
  const item = pages.flatMap((p) => p.items).find((x) => x.id === itemId);
  if (!item || beforeId === itemId) return pages;
  const fromPage = pages.find((p) => p.items.some((x) => x.id === itemId));
  // Başka sayfaya geçince serbest konum anlamını yitirir: hedefte otomatik yerleşsin.
  const moved: Item = fromPage && fromPage.id !== toPageId ? { ...item, at: undefined } : item;
  return pages.map((p) => {
    const without = p.items.filter((x) => x.id !== itemId);
    return p.id === toPageId ? { ...p, items: insertBefore(without, moved, beforeId) } : { ...p, items: without };
  });
}

// Parsel ızgarası: öğenin hücresini kaydeder.
export function placeItem(pages: Page[], itemId: string, pageId: string, at: At): Page[] {
  return mapPage(pages, pageId, (p) => ({ ...p, items: p.items.map((it) => (it.id === itemId ? { ...it, at } : it)) }));
}

// Linki bir sayfaya bırakmak: o sayfanın ilk grubuna, grup yoksa "Gelenler" grubuna ekler.
export function moveLinkToPage(pages: Page[], linkId: string, toPageId: string): Page[] {
  const target = pages.find((p) => p.id === toPageId);
  if (!target) return pages;
  const g = target.items.find((x): x is GroupItem => x.kind === 'group');
  if (g) return moveLink(pages, linkId, g.id, null);
  const inbox = newGroup('Gelenler');
  return moveLink(mapPage(pages, toPageId, (p) => ({ ...p, items: [...p.items, inbox] })), linkId, inbox.id, null);
}

export function movePage(pages: Page[], pageId: string, beforeId: string | null): Page[] {
  const page = pages.find((p) => p.id === pageId);
  return page && beforeId !== pageId ? insertBefore(pages, page, beforeId) : pages;
}

// Klavye: öğeyi bir adım öne/arkaya (dir -1 / +1).
export function nudge<T extends { id: string }>(list: T[], itemId: string, dir: -1 | 1): T[] {
  const i = list.findIndex((x) => x.id === itemId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

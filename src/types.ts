import type { TypeStyle } from './typestyle';
// Docs/05 veri modeli: Page > Item (grup ya da widget) > Link. Sıra = ızgaradaki sıra.
export type Size = 'S' | 'M' | 'L';
export type WidgetType = 'clock' | 'todo' | 'notes' | 'pomodoro' | 'countdown' | 'weather' | 'calendar' | 'search';

// 'icon': ikon paketinden seçilen tek renk SVG (data URL, CSS mask ile çizilir); 'image': kullanıcının küçük görseli.
export type LinkIcon = { type: 'icon'; value: string; name?: string } | { type: 'image'; value: string };
export interface Link { id: string; title: string; url: string; desc?: string; icon?: LinkIcon }

// Parsel ızgarası (Docs/05 §10): c/r hücre sütun/satırı, w/h hücre sayısı; h yoksa ilk ölçümde içeriğe göre doldurulur.
export interface At { c: number; r: number; w: number; h?: number }
// at: kartın hücresi (yoksa ilk boş yere otomatik yerleşir). locked: yer/boyut/içerik düzenleme kilitli.
export interface Pos { at?: At; locked?: boolean }
// Kart başına renk: zemin, üst şerit ya da ikisi. Yoksa genel kart rengini izler.
export type Tint = 'fill' | 'stripe' | 'both';
export interface Paint { color?: string; tint?: Tint }
export interface GroupItem extends Pos, Paint { kind: 'group'; id: string; size: Size; title: string; view: 'list' | 'tiles'; links: Link[]; type?: Partial<TypeStyle>; maxShown?: number }
export interface WidgetItem extends Pos, Paint { kind: 'widget'; id: string; size: Size; type: WidgetType; config: unknown }
export type Item = GroupItem | WidgetItem;

export type Group = GroupItem;
export interface Page { id: string; name: string; items: Item[] }

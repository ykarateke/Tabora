import type { TypeStyle } from './typestyle';
// Docs/05 veri modeli: Page > Item (grup ya da widget) > Link. Sıra = ızgaradaki sıra.
export type Size = 'S' | 'M' | 'L';
export type WidgetType = 'clock' | 'todo' | 'notes' | 'pomodoro' | 'countdown' | 'weather' | 'calendar';

// 'icon': ikon paketinden seçilen tek renk SVG (data URL, CSS mask ile çizilir); 'image': kullanıcının küçük görseli.
export type LinkIcon = { type: 'icon'; value: string; name?: string } | { type: 'image'; value: string };
export interface Link { id: string; title: string; url: string; desc?: string; icon?: LinkIcon }

// col/y: serbest düzende kullanıcının istediği konum (sütun indeksi, px); yoksa otomatik yerleşir.
// ox: sütun içinde piksel kayması (dar kartı sütunun sağına/ortasına koymak için).
export interface Pos { col?: number; y?: number; ox?: number; locked?: boolean } // locked: yer/boyut/içerik düzenleme kilitli
// Kart başına renk: zemin, üst şerit ya da ikisi. Yoksa genel kart rengini izler.
export type Tint = 'fill' | 'stripe' | 'both';
export interface Paint { color?: string; tint?: Tint }
// span: serbest genişlik (sütun sayısı); yoksa size (S/M/L = 1/2/3) geçerli.
export interface Span { span?: number; w?: number } // w: piksel genişliği (span/size'a üstün)
export interface GroupItem extends Pos, Paint, Span { kind: 'group'; id: string; size: Size; title: string; view: 'list' | 'tiles'; links: Link[]; type?: Partial<TypeStyle> }
export interface WidgetItem extends Pos, Paint, Span { kind: 'widget'; id: string; size: Size; type: WidgetType; config: unknown }
export type Item = GroupItem | WidgetItem;

export type Group = GroupItem;
export interface Page { id: string; name: string; items: Item[] }

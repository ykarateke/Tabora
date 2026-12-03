// Docs/05 veri modeli: Page > Item (grup ya da widget) > Link. Sıra = ızgaradaki sıra.
export type Size = 'S' | 'M' | 'L';
export type WidgetType = 'clock' | 'todo' | 'notes' | 'pomodoro' | 'countdown' | 'weather';

// 'icon': ikon paketinden seçilen tek renk SVG (data URL, CSS mask ile çizilir); 'image': kullanıcının küçük görseli.
export type LinkIcon = { type: 'icon'; value: string; name?: string } | { type: 'image'; value: string };
export interface Link { id: string; title: string; url: string; desc?: string; icon?: LinkIcon }

// col/y: serbest düzende kullanıcının istediği konum (sütun indeksi, px); yoksa otomatik yerleşir.
export interface Pos { col?: number; y?: number }
export interface GroupItem extends Pos { kind: 'group'; id: string; size: Size; title: string; view: 'list' | 'tiles'; links: Link[] }
export interface WidgetItem extends Pos { kind: 'widget'; id: string; size: Size; type: WidgetType; config: unknown }
export type Item = GroupItem | WidgetItem;

export type Group = GroupItem;
export interface Page { id: string; name: string; items: Item[] }

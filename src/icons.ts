// Arayüz ikonları: Tabler Icons (MIT) + DuckDuckGo/Brave için Simple Icons (CC0), derleme zamanında ham SVG olarak gömülür.
import brand_bing from '@tabler/icons/outline/brand-bing.svg?raw';
import brand_google from '@tabler/icons/outline/brand-google.svg?raw';
import bookmarks from '@tabler/icons/outline/bookmarks.svg?raw';
import calendar from '@tabler/icons/outline/calendar.svg?raw';
import check from '@tabler/icons/outline/check.svg?raw';
import checklist from '@tabler/icons/outline/checklist.svg?raw';
import chevron_down from '@tabler/icons/outline/chevron-down.svg?raw';
import chevron_left from '@tabler/icons/outline/chevron-left.svg?raw';
import chevron_right from '@tabler/icons/outline/chevron-right.svg?raw';
import file_import from '@tabler/icons/outline/file-import.svg?raw';
import folder from '@tabler/icons/outline/folder.svg?raw';
import clock from '@tabler/icons/outline/clock.svg?raw';
import clock_play from '@tabler/icons/outline/clock-play.svg?raw';
import cloud from '@tabler/icons/outline/cloud.svg?raw';
import cloud_fog from '@tabler/icons/outline/cloud-fog.svg?raw';
import cloud_rain from '@tabler/icons/outline/cloud-rain.svg?raw';
import cloud_storm from '@tabler/icons/outline/cloud-storm.svg?raw';
import confetti from '@tabler/icons/outline/confetti.svg?raw';
import dots from '@tabler/icons/outline/dots.svg?raw';
import grip_vertical from '@tabler/icons/outline/grip-vertical.svg?raw';
import hourglass from '@tabler/icons/outline/hourglass.svg?raw';
import lock from '@tabler/icons/outline/lock.svg?raw';
import lock_open from '@tabler/icons/outline/lock-open.svg?raw';
import menu_2 from '@tabler/icons/outline/menu-2.svg?raw';
import mood_smile from '@tabler/icons/outline/mood-smile.svg?raw';
import notes from '@tabler/icons/outline/notes.svg?raw';
import pencil from '@tabler/icons/outline/pencil.svg?raw';
import photo from '@tabler/icons/outline/photo.svg?raw';
import plus from '@tabler/icons/outline/plus.svg?raw';
import search from '@tabler/icons/outline/search.svg?raw';
import settings from '@tabler/icons/outline/settings.svg?raw';
import snowflake from '@tabler/icons/outline/snowflake.svg?raw';
import sun from '@tabler/icons/outline/sun.svg?raw';
import temperature_sun from '@tabler/icons/outline/temperature-sun.svg?raw';
import x from '@tabler/icons/outline/x.svg?raw';
import brave from './icons/brands/brave.svg?raw';
import duckduckgo from './icons/brands/duckduckgo.svg?raw';

const OUTLINE = {
  'brand-bing': brand_bing, 'brand-google': brand_google, bookmarks, calendar, check, checklist, 'chevron-down': chevron_down, 'chevron-left': chevron_left, 'chevron-right': chevron_right, 'file-import': file_import, folder, clock, 'clock-play': clock_play,
  cloud, 'cloud-fog': cloud_fog, 'cloud-rain': cloud_rain, 'cloud-storm': cloud_storm, confetti, dots, 'grip-vertical': grip_vertical,
  hourglass, lock, 'lock-open': lock_open, 'menu-2': menu_2, 'mood-smile': mood_smile, notes, pencil, photo, plus, search, settings, snowflake, sun, 'temperature-sun': temperature_sun, x,
};
const FILLED = { brave, duckduckgo };

export type IconName = keyof typeof OUTLINE | keyof typeof FILLED;

// SVG kabuğunu, başlığı ve Tabler'in arka plan kutusunu atıp yalnızca çizim işaretlemesini bırakır.
const inner = (svg: string) =>
  svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '').replace(/<path stroke="none"[^>]*\/>/, '').trim();

export const ICONS = Object.fromEntries([
  ...Object.entries(OUTLINE).map(([k, v]) => [k, { inner: inner(v), filled: false }]),
  ...Object.entries(FILLED).map(([k, v]) => [k, { inner: inner(v), filled: true }]),
]) as Record<IconName, { inner: string; filled: boolean }>;

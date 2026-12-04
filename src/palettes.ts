// Tek kaynak: hem CSS değişkenleri (applyPalette) hem shader renkleri (sky-gl.ts) buradan beslenir.
import { ensureContrast, hexToRgb as hexToRgb255, hslToRgb, rgbToHex, rgbToHsl, type RGB } from './color';
import type { ImageLook } from './wallpaper';

export interface Mode { paper: string; ink: string; land: string; haze: string; sun: string; moon: string }
export interface Palette {
  id: string;
  name: string;
  light: Mode;
  dark: Mode;
  sky: { dayTop: string; dayBot: string; nightTop: string; nightBot: string; glow: string };
}

export const PALETTES: Palette[] = [
  {
    id: 'murekkep', name: 'Mürekkep',
    light: { paper: '#e4dccb', ink: '#25211e', land: '#25211e', haze: '#e4dccb', sun: '#d9833f', moon: '#f6f1e4' },
    dark: { paper: '#2f2a27', ink: '#e9e0cf', land: '#0e0c0b', haze: '#6b6258', sun: '#d9833f', moon: '#efe7d4' },
    sky: { dayTop: '#c7c4b8', dayBot: '#ede3d1', nightTop: '#120f0e', nightBot: '#38302b', glow: '#d97338' },
  },
  {
    id: 'okyanus', name: 'Okyanus',
    light: { paper: '#d8e3e6', ink: '#1b2a31', land: '#1b2a31', haze: '#dfe9eb', sun: '#f0a95b', moon: '#f2f6f7' },
    dark: { paper: '#1d2a31', ink: '#dbe8ec', land: '#0a1418', haze: '#4f6a75', sun: '#f0a95b', moon: '#e6f0f3' },
    sky: { dayTop: '#aebfc7', dayBot: '#e6eff0', nightTop: '#081015', nightBot: '#24404b', glow: '#e8935a' },
  },
  {
    id: 'orman', name: 'Orman',
    light: { paper: '#dde3cf', ink: '#1f2a1d', land: '#1f2a1d', haze: '#e3e8d6', sun: '#e0a64a', moon: '#f3f4e4' },
    dark: { paper: '#1f271d', ink: '#e1e8d3', land: '#0b110a', haze: '#55664d', sun: '#e0a64a', moon: '#eef0da' },
    sky: { dayTop: '#b5c3a2', dayBot: '#ebeedb', nightTop: '#0a1109', nightBot: '#2a3a27', glow: '#d98b3c' },
  },
  {
    id: 'gun-batimi', name: 'Gün Batımı',
    light: { paper: '#f0dccb', ink: '#3a2220', land: '#3a2220', haze: '#f6e3d3', sun: '#e4572e', moon: '#fbeee2' },
    dark: { paper: '#3a2420', ink: '#f6e1d3', land: '#170c0b', haze: '#8a5a4d', sun: '#e4572e', moon: '#f8e7d8' },
    sky: { dayTop: '#e6b99f', dayBot: '#f9e6d3', nightTop: '#1a0d0f', nightBot: '#5a2e2b', glow: '#ee6a3c' },
  },
  {
    id: 'mor-gece', name: 'Mor Gece',
    light: { paper: '#dcd7e8', ink: '#241f33', land: '#241f33', haze: '#e4e0ef', sun: '#e08a6b', moon: '#f4f1fb' },
    dark: { paper: '#231f33', ink: '#e6e1f2', land: '#0d0a16', haze: '#5d5580', sun: '#e08a6b', moon: '#ece8f8' },
    sky: { dayTop: '#b8b0d0', dayBot: '#ebe7f5', nightTop: '#0b0816', nightBot: '#342c57', glow: '#d9796a' },
  },
  {
    id: 'gul-kurusu', name: 'Gül Kurusu',
    light: { paper: '#ead9d6', ink: '#2f1f22', land: '#2f1f22', haze: '#f1e3e0', sun: '#c97b84', moon: '#faf0ee' },
    dark: { paper: '#2e1f22', ink: '#efdcd9', land: '#120a0c', haze: '#7a4f56', sun: '#c97b84', moon: '#f4e6e3' },
    sky: { dayTop: '#d3b2b0', dayBot: '#f5e6e3', nightTop: '#150b0e', nightBot: '#4b2b32', glow: '#d9808a' },
  },
];

export const paletteById = (id: string) => PALETTES.find((p) => p.id === id) ?? PALETTES[0]!;

export const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

export const applyPalette = (p: Palette, theme: 'light' | 'dark') => applyMode(p[theme], theme);

export function applyMode(m: Mode, theme: 'light' | 'dark') {
  const root = document.documentElement;
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set('--paper', m.paper); set('--ink', m.ink); set('--land', m.land);
  set('--haze', m.haze); set('--sun', m.sun); set('--moon', m.moon);
  set('--text', m.ink);
  set('--text-2', 'color-mix(in srgb, var(--ink) 62%, transparent)');
  set('--line', 'color-mix(in srgb, var(--ink) 13%, transparent)');
  // Menü/form/çekmece gibi opak yüzeyler kart ayarından etkilenmez: tema jetonlarını ayrıca tutar.
  set('--surf-text', m.ink); set('--surf-ink', m.ink); set('--surf-paper', m.paper);
  set('--surf-text-2', 'color-mix(in srgb, ' + m.ink + ' 62%, transparent)');
  set('--surf-line', 'color-mix(in srgb, ' + m.ink + ' 13%, transparent)');
  root.dataset.theme = theme;
}

// Yüklenen görselden arayüz renkleri: cam tabanı ortalama renkten, metin yüksek kontrastlı, vurgu görselin vurgu rengi.
export function modeFromImage(look: ImageLook, theme: 'light' | 'dark'): Mode {
  const avg = cHex(look.avg);
  const [h, s0] = rgbToHsl(avg);
  const [hd] = rgbToHsl(cHex(look.dominant));
  const light = theme === 'light';
  const paper = hslToRgb([h, Math.min(s0, 0.35), light ? 0.9 : 0.14]);
  // Cam, görselin üstüne ~%58 opaklıkla biner: kontrastı bu karışık zemine göre hesapla.
  const glassBg = paper.map((v, i) => v * 0.58 + avg[i]! * 0.42) as RGB;
  const ink = ensureContrast(hslToRgb([hd, Math.min(s0, 0.3), light ? 0.1 : 0.93]), glassBg, 6);
  const sun = ensureContrast(cHex(look.accent), glassBg, 3);
  const x = rgbToHex;
  return { paper: x(paper), ink: x(ink), land: x(ink), haze: x(paper), sun: x(sun), moon: x(paper) };
}

const cHex = hexToRgb255;

// Shader'ın gökyüzü rengi (gündüz/gece karışımı) için CSS karşılığı: Three.js hazır olana kadar yer tutucu.
export function skyGradient(p: Palette, hour: number): string {
  const elev = Math.sin((Math.PI * (hour - 6)) / 12);
  const x = Math.min(1, Math.max(0, (elev + 0.12) / 0.42));
  const day = x * x * (3 - 2 * x);
  const mixHex = (n: string, d: string) => {
    const a = hexToRgb255(n), b = hexToRgb255(d);
    return `rgb(${[0, 1, 2].map((i) => Math.round(a[i]! * (1 - day) + b[i]! * day)).join(',')})`;
  };
  return `linear-gradient(to top, ${mixHex(p.sky.nightBot, p.sky.dayBot)} 20%, ${mixHex(p.sky.nightTop, p.sky.dayTop)} 100%)`;
}

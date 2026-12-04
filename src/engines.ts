// Arama motorları (saf veri): ana arama çubuğu ve Arama widget'ı paylaşır.
import type { IconName } from './icons';

export const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=', icon: 'brand-google' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=', icon: 'duckduckgo' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=', icon: 'brave' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=', icon: 'brand-bing' },
} as const satisfies Record<string, { name: string; url: string; icon: IconName }>;
export type EngineId = keyof typeof ENGINES;
export const isEngine = (v: unknown): v is EngineId => typeof v === 'string' && v in ENGINES;

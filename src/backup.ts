import { normalizeUrl } from './url';
import { sanitize, type Settings } from './settings';
import type { Group, Page } from './types';

// Docs/05 §5: sürümlü dışa aktarma biçimi.
const MAX_BYTES = 5_000_000;

export const buildExport = (pages: Page[], settings: Settings) =>
  JSON.stringify({ format: 'tabora-export', formatVersion: 1, exportedAt: new Date().toISOString(), pages, settings }, null, 2);

const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v.slice(0, 300) : fallback);
const id = (v: unknown) => (typeof v === 'string' && v ? v : crypto.randomUUID());

// Hatalıysa Türkçe hata metni döner; değilse temizlenmiş veri.
export function parseImport(text: string): { pages: Page[]; settings: Settings } | string {
  if (text.length > MAX_BYTES) return 'Dosya çok büyük (en fazla 5 MB).';
  let data: any;
  try { data = JSON.parse(text); } catch { return 'Dosya geçerli bir JSON değil.'; }
  if (data?.format !== 'tabora-export' || !Array.isArray(data.pages)) return 'Bu bir Tabora yedeği değil.';
  if (data.formatVersion !== 1) return 'Bu yedek daha yeni bir sürümden; Tabora\'yı güncelle.';

  const pages: Page[] = data.pages.slice(0, 50).map((p: any): Page => ({
    id: id(p?.id),
    name: str(p?.name, 'Sayfa'),
    groups: (Array.isArray(p?.groups) ? p.groups : []).slice(0, 100).map((g: any): Group => ({
      id: id(g?.id),
      title: str(g?.title, 'Grup'),
      links: (Array.isArray(g?.links) ? g.links : []).slice(0, 500).flatMap((l: any) => {
        const url = normalizeUrl(typeof l?.url === 'string' ? l.url : '');
        return url ? [{ id: id(l?.id), title: str(l?.title, new URL(url).hostname), url }] : [];
      }),
    })),
  }));
  if (!pages.length) return 'Yedekte hiç sayfa yok.';
  return { pages, settings: sanitize(data.settings) };
}

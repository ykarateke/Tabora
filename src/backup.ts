import { sanitize, type Settings } from './settings';
import { sanitizePages } from './model';
import type { Page } from './types';

// Docs/05 §5: sürümlü dışa aktarma. v2 = items (grup + widget); v1 (groups) de okunur.
const MAX_BYTES = 5_000_000;

export const buildExport = (pages: Page[], settings: Settings) =>
  JSON.stringify({ format: 'tabora-export', formatVersion: 2, exportedAt: new Date().toISOString(), pages, settings }, null, 2);

// Hatalıysa Türkçe hata metni döner; değilse temizlenmiş veri.
export function parseImport(text: string): { pages: Page[]; settings: Settings } | string {
  if (text.length > MAX_BYTES) return 'Dosya çok büyük (en fazla 5 MB).';
  let data: any;
  try { data = JSON.parse(text); } catch { return 'Dosya geçerli bir JSON değil.'; }
  if (data?.format !== 'tabora-export' || !Array.isArray(data.pages)) return 'Bu bir Tabora yedeği değil.';
  if (data.formatVersion !== 1 && data.formatVersion !== 2) return "Bu yedek daha yeni bir sürümden; Tabora'yı güncelle.";
  const pages = sanitizePages(data.pages);
  if (!pages.length) return 'Yedekte hiç sayfa yok.';
  return { pages, settings: sanitize(data.settings) };
}

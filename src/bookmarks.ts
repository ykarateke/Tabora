// Tarayıcı yer imlerini (ağaç) Tabora gruplarına çevirir. Saf mantık; API/dosya okuma arayüzde.
import { normalizeUrl } from './url';

export interface BNode { title?: string; url?: string; children?: BNode[] }
export interface ImportGroup { title: string; links: { title: string; url: string }[] }

const MAX_LINKS = 500; // sanitizeLinks sınırıyla aynı
const clean = (s: unknown, d: string) => (typeof s === 'string' && s.trim() ? s.trim().slice(0, 80) : d);

// Her klasör kendi doğrudan yer imleriyle bir grup olur; iç içe klasör "Üst / Alt" adını alır.
// Yalnızca http(s) adresler (bookmarklet, chrome:// vb. atlanır); aynı adres bir kez.
export function toGroups(root: BNode, rootTitle = 'Yer imleri'): ImportGroup[] {
  const out: ImportGroup[] = [];
  const seen = new Set<string>();
  const walk = (node: BNode, path: string[]) => {
    const links: ImportGroup['links'] = [];
    for (const c of node.children ?? []) {
      if (c.children) continue;
      // Şemasız ya da http(s) dışı adresler (chrome://, javascript:, file:) alınmaz; normalizeUrl şemasızı https'e çevirdiği için önce şema denetlenir.
      const url = typeof c.url === 'string' && /^https?:\/\//i.test(c.url.trim()) ? normalizeUrl(c.url) : null;
      if (!url || seen.has(url) || links.length >= MAX_LINKS) continue;
      seen.add(url);
      links.push({ title: clean(c.title, new URL(url).hostname.replace(/^www\./, '')), url });
    }
    if (links.length) out.push({ title: path.join(' / ') || rootTitle, links });
    for (const c of node.children ?? []) if (c.children) walk(c, [...path, clean(c.title, 'Klasör')]);
  };
  // Tarayıcı kökü adsızdır; ilk düzey klasörler (Yer imleri çubuğu vb.) doğrudan başlık olur.
  walk(root, []);
  return out;
}

export const countLinks = (g: ImportGroup[]) => g.reduce((n, x) => n + x.links.length, 0);

// Netscape yer imi HTML'i (Chrome, Brave, Firefox "Yer imlerini dışa aktar").
export function parseNetscapeHtml(html: string): BNode {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (dl: Element): BNode[] => {
    const nodes: BNode[] = [];
    // DOMParser <DT> içine alt <DL>'yi yerleştirebilir ya da kardeş bırakabilir; ikisi de karşılanır.
    const items = Array.from(dl.children);
    for (let i = 0; i < items.length; i++) {
      const dt = items[i]!;
      if (dt.tagName !== 'DT') continue;
      const a = Array.from(dt.children).find((c) => c.tagName === 'A');
      const h3 = Array.from(dt.children).find((c) => c.tagName === 'H3');
      if (h3) {
        const sub = Array.from(dt.children).find((c) => c.tagName === 'DL') ?? (items[i + 1]?.tagName === 'DL' ? items[i + 1] : undefined);
        nodes.push({ title: h3.textContent ?? '', children: sub ? walk(sub) : [] });
      } else if (a) {
        nodes.push({ title: a.textContent ?? '', url: a.getAttribute('href') ?? '' });
      }
    }
    return nodes;
  };
  const top = doc.querySelector('dl');
  return { children: top ? walk(top) : [] };
}

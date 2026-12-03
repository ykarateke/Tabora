// Tam Tabler paketi (5.500+ ikon): yalnızca ikon seçici açılınca dinamik import ile yüklenir (bu dosya ayrı parçadır).
import nodes from '@tabler/icons/tabler-nodes-outline.json';

type Node = [string, Record<string, string | number>];
const PACK = nodes as unknown as Record<string, Node[]>;

export const NAMES: string[] = Object.keys(PACK);

// Türkçe aranan sık sözcükler ve karşılık gelen paket adı parçası (paket adları İngilizce).
const TR: Record<string, string> = {
  ara: 'search', ev: 'home', posta: 'mail', oyun: 'gamepad', muzik: 'music', müzik: 'music', harita: 'map', alisveris: 'shopping', alışveriş: 'shopping',
  kod: 'code', bulut: 'cloud', kitap: 'book', para: 'coin', saat: 'clock', ayar: 'settings', kullanici: 'user', kullanıcı: 'user', yildiz: 'star', yıldız: 'star',
  kalp: 'heart', klasor: 'folder', klasör: 'folder', belge: 'file', foto: 'photo', resim: 'photo', telefon: 'phone', arac: 'car', araç: 'car', ucak: 'plane', uçak: 'plane',
};

export function search(query: string, brandsOnly: boolean): string[] {
  const q = query.trim().toLowerCase();
  const term = TR[q] ?? q;
  return NAMES.filter((n) => (!brandsOnly || n.startsWith('brand-')) && (!term || n.includes(term)));
}

// Çizim işaretlemesi (iç kısım). Veri paketten geldiği için güvenilir; yine de yalnızca bilinen öznitelikler yazılır.
const esc = (v: string | number) => String(v).replace(/"/g, '&quot;');
export function innerOf(name: string): string {
  return (PACK[name] ?? []).map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`).join('');
}

// Seçilen ikon: tek renk SVG data URL (CSS mask ile çizilir, rengi `currentColor` olur).
export function toDataUrl(name: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${innerOf(name)}</svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

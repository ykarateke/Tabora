import { defineConfig } from 'wxt';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';

// `?raw` SVG'lerden yalnızca çizim işaretlemesini gömer (kabuk, başlık ve sınıf adları paketi şişirmesin).
const svgInner = {
  name: 'svg-inner',
  enforce: 'pre' as const,
  load(id: string) {
    const [file, query] = id.split('?');
    if (query !== 'raw' || !file?.endsWith('.svg')) return null;
    const inner = readFileSync(file, 'utf8')
      .replace(/^[\s\S]*?<svg[^>]*>/, '')
      .replace(/<\/svg>\s*$/, '')
      .replace(/<title>[\s\S]*?<\/title>/, '')
      .replace(/<path stroke="none"[^>]*\/>/, '')
      .replace(/\s+/g, ' ')
      .trim();
    return `export default ${JSON.stringify(inner)}`;
  },
};

export default defineConfig({
  vite: () => ({ plugins: [svgInner, preact()] }),
  // Tarayıcıya göre manifest: `favicon` izni yalnızca Chromium'da var (Firefox'ta yok); Firefox'ta kimlik ve veri toplama beyanı gerekir.
  manifest: ({ browser }) => ({
    name: 'Tabora',
    description: 'Yeni sekmeyi kişisel başlangıç sayfasına çevir.',
    homepage_url: 'https://github.com/ykarateke/Tabora',
    // Docs/08: zorunlu izinler minimumda; diğerleri sonra optional_permissions ile.
    permissions: browser === 'firefox' ? ['storage', 'activeTab'] : ['storage', 'favicon', 'activeTab'],
    // Ctrl+Shift+P (macOS: Command+Shift+P): açık sekmeyi hızlı kaydet popup'ını açar.
    commands: { _execute_action: { suggested_key: { default: 'Ctrl+Shift+P', mac: 'Command+Shift+P' }, description: 'Açık sekmeyi Tabora\'ya kaydet' } },
    // Yer imi içe aktarma tıklanınca istenir (kurulumda uyarı çıkmaz).
    optional_permissions: ['bookmarks'],
    // Eksik link ikonları için tek adres (yalnızca site adı gider; Ayarlar > Veri'den kapatılır).
    host_permissions: ['https://icons.duckduckgo.com/*'],
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'tabora@ykarateke.github.io',
          strict_min_version: '121.0', // :has(), container queries, backdrop-filter
          data_collection_permissions: { required: ['none'] }, // Tabora hiçbir veri toplamaz
        },
      },
    }),
  }),
});

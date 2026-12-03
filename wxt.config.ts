import { defineConfig } from 'wxt';
import preact from '@preact/preset-vite';

export default defineConfig({
  vite: () => ({ plugins: [preact()] }),
  manifest: {
    name: 'Tabora',
    description: 'Yeni sekmeyi kişisel başlangıç sayfasına çevir.',
    // Docs/08: zorunlu izinler minimumda; diğerleri sonra optional_permissions ile.
    permissions: ['storage', 'favicon'],
  },
});

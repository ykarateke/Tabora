import type { Page } from './types';

// shortcut: sabit örnek veri, kalıcı depolama (IndexedDB) Faz 1'de, bkz. Docs/14.
export const pages: Page[] = [
  {
    id: 'home',
    name: 'Anasayfa',
    groups: [
      {
        id: 'dev',
        title: 'Geliştirici',
        links: [
          { id: 'gh', title: 'Github', url: 'https://github.com' },
          { id: 'fig', title: 'Figma', url: 'https://figma.com' },
        ],
      },
      {
        id: 'ai',
        title: 'Yapay Zeka',
        links: [
          { id: 'claude', title: 'Claude', url: 'https://claude.ai' },
          { id: 'gemini', title: 'Gemini', url: 'https://gemini.google.com' },
        ],
      },
    ],
  },
];

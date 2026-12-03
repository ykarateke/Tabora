# 11 — Teknoloji Yığını ve Repo Yapısı

> Mevcut kod tabanı bilinmediği için bu **sıfırdan öneridir** (ADR bekleyen: K-03). Seçimler "az bağımlılık, küçük paket, uzun vadeli bakım" ölçütüyle yapıldı.

## 1. Seçimler

| Alan | Öneri | Gerekçe | Alternatif |
|------|-------|---------|-----------|
| Dil | **TypeScript** (strict) | Tip güvenliği, şema/tip paylaşımı | – |
| Eklenti çatısı | **WXT** (Vite tabanlı) | Çok tarayıcı (Chrome/Edge/Firefox/Safari), manifest üretimi, HMR, depolama/i18n yardımcıları, aktif ekosistem (2026 karşılaştırmalarda yeni projeler için öne çıkan) | CRXJS, Plasmo (bakım yavaşlama raporları), el yapımı Vite |
| UI çalışma zamanı | **Preact** (+ signals) *veya* **Svelte 5** | Çok küçük paket (hız bütçesi), bileşen modeli | React (daha ağır), Solid |
| Stil | **CSS** (tasarım belirteçleri, CSS değişkenleri, `@layer`) + isteğe bağlı küçük yardımcı | Cam efekti/tema dinamik; çalışma zamanı CSS-in-JS yok | Tailwind (derleme-zamanı, kabul edilebilir) |
| Depolama | **IndexedDB** + ince sarmalayıcı (idb/Dexie) | İşlemli, indeksli | – |
| Doğrulama | **Zod** (veya Valibot — daha küçük) | Çalışma zamanı şema = tip | – |
| Arama | **uFuzzy / fuse benzeri** hafif bulanık arama | Türkçe harf katlama ile | MiniSearch |
| Sürükle-bırak | **Native Pointer Events + küçük kütüphane** (örn. dnd-kit eşdeğeri/özel) | Klavye erişilebilirliği şart | – |
| Sıralama | Fractional indexing (küçük kütüphane) | Sync dostu | – |
| Markdown | Hafif ayrıştırıcı + **DOMPurify** | Güvenli render | – |
| Kripto | **Web Crypto** + Argon2id WASM (denetlenmiş) | Kendi kripto yok | – |
| Test | **Vitest** (birim), **Playwright** (E2E, eklenti yüklü Chromium/Firefox), axe (a11y) | Hızlı, standart | – |
| Lint/format | **ESLint + Prettier** (veya Biome) | Tek tip kod | – |
| Monorepo | **pnpm workspaces** (+ Turborepo isteğe bağlı) | Paket ayrımı, önbellek | npm workspaces |
| Sürüm/yayın | **Changesets**, GitHub Actions | Otomatik sürüm notu | – |
| i18n | Mesaj katalogları (JSON/ICU), çeviri aracı Weblate/Crowdin | Topluluk | – |
| Cloud (P2) | Hafif sunucu (Node/Bun veya Go) + PostgreSQL/SQLite + nesne depolama; Docker ile self-host | E2EE blob deposu | – |
| Site/dokümantasyon | Statik site (Astro/VitePress) | Hızlı, gizlilik politikası barındırma | – |

**Bağımlılık politikası:** Yeni bağımlılık için gerekçe + boyut + lisans + bakım durumu kontrolü (PR şablonunda kutu). Paket boyutu CI bütçesiyle denetlenir.

## 2. Repo yapısı (öneri)

```
tabora/
├─ apps/
│  ├─ extension/        # WXT uygulaması (newtab, background, popup, sidepanel)
│  ├─ cloud/            # (P2) sync sunucusu
│  └─ site/             # dokümantasyon + tanıtım + gizlilik
├─ packages/
│  ├─ core-domain/  core-storage/  core-search/  core-sync/
│  ├─ core-theme/   core-i18n/     core-platform/
│  ├─ ui/           # paylaşılan bileşenler
│  └─ widgets/      # clock, todo, notes, weather, rss, pomodoro, …
├─ schemas/         # JSON Schema (export formatı, tema, widget manifest)
├─ docs/            # bu doküman seti (yayında Docs/)
├─ assets/          # duvar kağıtları + ASSETS.md (lisanslar)
├─ e2e/             # Playwright senaryoları
├─ .github/         # workflows, ISSUE_TEMPLATE, PULL_REQUEST_TEMPLATE
├─ LICENSE  NOTICE  README.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  SECURITY.md  PERMISSIONS.md  CHANGELOG.md
└─ package.json  pnpm-workspace.yaml  tsconfig.base.json
```

## 3. Kod standartları

- TS `strict`, `noUncheckedIndexedAccess`; `any` yasak (lint).
- Saf mantık `core-*` içinde; yan etkiler (tarayıcı API) yalnızca `core-platform` ve `apps`.
- Dosya adlandırma: `kebab-case`; bileşen `PascalCase`; sabit `SCREAMING_SNAKE`.
- Commit: **Conventional Commits**; PR küçük ve odaklı; her PR test içerir.
- Bağımlılık yönü kuralları `eslint-plugin-boundaries`/benzeri ile zorlanır.
- Hata: `Result` benzeri açık hata dönüşü domain katmanında; UI sınırında yakalanır.
- Yorumlar "neden"i açıklar; kamu API'leri TSDoc.

## 4. Ortam ve araçlar

- Node LTS, pnpm sürümü `packageManager` alanıyla sabit.
- Yerel geliştirme: `pnpm dev` (Chromium/Firefox profilleriyle), `pnpm test`, `pnpm lint`, `pnpm build:all`, `pnpm zip` (mağaza paketleri).
- `.nvmrc`/`.tool-versions`, `.editorconfig`, devcontainer (isteğe bağlı).
- Ortam gizli anahtarları yalnızca CI'da (mağaza API anahtarları); repoda yok.

## 5. Dokümantasyon kuralları

- `docs/` Markdown, mimari kararlar **ADR** formatında (`docs/adr/NNNN-baslik.md`).
- Her özellik PR'ı ilgili spesifikasyonu (Doküman 06) günceller.
- Kamuya açık sitede kullanıcı kılavuzu ayrı (Doküman 15).

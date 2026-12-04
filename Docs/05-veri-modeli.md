# 05 — Veri Modeli ve Depolama

## 1. Depolama stratejisi

Chrome belgelerine göre sınırlar: `storage.sync` ≈ **100 KB toplam, 8 KB/öğe, 512 öğe, saatte 1800 yazma**; `storage.local` varsayılan **10 MB** (`unlimitedStorage` izniyle sınırsız); `storage.session` 10 MB, tarayıcı kapanınca silinir. Yer imi/link veri seti ve görseller bu sınırlara sığmaz → **IndexedDB birincil depo**.

| Veri | Depo | Neden |
|------|------|-------|
| Sayfalar, gruplar, linkler, notlar, görevler, oturumlar, op-log | **IndexedDB** | Büyük, indeksli, işlemli |
| Duvar kağıdı blob'ları, özel ikonlar | **IndexedDB (Blob)** / OPFS | İkili veri; `unlimitedStorage` ile kota rahat |
| Ayarlar (tema, arama motoru, dil, kısayollar) | `storage.local` (+ `storage.sync` aynası) | Küçük, hızlı senkron okuma |
| Render snapshot (hızlı açılış) | `storage.local` | Tek küçük JSON |
| Geçici durum (ilerleme, kilit) | `storage.session` | Bellek içi, oturumluk |
| Hassas (sync anahtarı, API anahtarları) | `storage.local` **şifreli** (anahtar kullanıcı parolasından) veya yalnızca `storage.session` | Düz metin saklanmaz |

> `unlimitedStorage` izni kurulum uyarısı tetiklemez; yine de gerekçesi mağaza notunda belirtilir (Doküman 08).

`storage.sync` yalnızca **küçük ayar alt kümesi** için kullanılır (≤ ~20 KB, öğe başına < 4 KB, yazma debounce ≥ 10 sn); büyük veri için F-74/F-75/F-76 sync adaptörleri.

## 2. Varlıklar (mantıksal şema)

Tüm kayıtlar ortak alanlara sahiptir: `id` (UUIDv7, sıralanabilir), `createdAt`, `updatedAt`, `deletedAt?` (yumuşak silme), `rev` (artan sürüm, sync için), `deviceId` (son yazan).

### Workspace / Page
| Alan | Tip | Not |
|------|-----|-----|
| `id`, `name` | string | |
| `order` | fractional index (string) | Sürükle-bırak sıralama için çakışmasız |
| `icon?`, `color?` | | |
| `layout` | enum (masonry/grid/free) + sütun sayısı | |
| `themeOverrideId?`, `wallpaperId?` | ref | Sayfa bazlı görünüm |
| `widgets[]` | WidgetInstance listesi | |

### Group (kart)
`id`, `pageId`, `title`, `icon?`, `color?`, `order`, `collapsed`, `position?` (serbest modda x,y,w,h), `sortMode` (manuel/alfabetik/en çok tıklanan).

### Link
| Alan | Tip |
|------|-----|
| `groupId`, `title`, `url` | string (normalize edilmiş) |
| `icon` | `{type: favicon|emoji|image|letter, value}` |
| `description?`, `tags[]` | |
| `order` | fractional index |
| `stats` | `{clicks, lastOpenedAt}` (yerel, sync'e dahil edilmez — seçenek) |
| `healthState?` | ok/redirect/broken + `checkedAt` |

### WidgetInstance
`id`, `type` (kayıt kimliği), `pageId`, `position`, `config` (widget ayar şeması ile doğrulanır), `version`.

### Todo / Note
- Todo: `listId`, `text`, `done`, `due?`, `priority`, `order`.
- Note: `title`, `bodyMarkdown`, `pinned`, `pageId?`.

### Session (sekme oturumu)
`id`, `name`, `capturedAt`, `windows[]` → `tabs[] {url, title, pinned, groupId?}`; `tags`.

### Wallpaper / Theme
- Wallpaper: `kind` (builtin/upload/solid/gradient/provider), `blobRef?`, `blurhash`, `dominantColors`, `effects {blur, dim, brightness}`, `attribution?`.
- Theme: `tokens` (renkler, yarıçap, cam opaklığı, font), `mode`, `id`, `source` (builtin/user/imported).

### Settings (tek kayıt)
`language`, `searchEngineId`, `bangs[]`, `openLinksIn`, `shortcuts{}`, `themeId`, `layoutDefaults`, `privacy {suggestions:false, telemetry:false}`, `backup {autoKeep:N}`, `sync {mode, adapter, lastSyncAt}`, `schemaVersion`.

### OpLog (sync/undo)
`opId`, `entity`, `entityId`, `type` (create/update/delete/move), `patch` (alan düzeyinde), `ts` (HLC — hibrit mantıksal saat), `deviceId`, `synced:boolean`.

### SearchIndex (türetilmiş, yeniden üretilebilir)
Ad/URL/etiket üzerinde bulanık arama indeksi; **yedeğe girmez**, açılışta/gerektiğinde yeniden kurulur.

## 3. İndeksler (IndexedDB)

| Depo | İndeksler |
|------|-----------|
| links | `groupId+order`, `tags` (multiEntry), `url` (tekrar tespiti), `updatedAt` |
| groups | `pageId+order` |
| pages | `order` |
| oplog | `synced`, `ts` |
| sessions | `capturedAt` |
| notes/todos | `listId+order`, `pageId` |

## 4. Bütünlük kuralları

- `Link.groupId` → var olan `Group`; `Group.pageId` → var olan `Page`. Silme **kademeli yumuşak silme** (sayfa silinince grup/link `deletedAt` alır; çöp kutusundan birlikte geri gelir).
- URL normalizasyonu: şema küçük harf, gereksiz `#`/izleme parametreleri temizliği **isteğe bağlı**, IDN → punycode karşılaştırma.
- Sıralama: **fractional indexing** — iki öğe arasına ekleme tek kayıt yazar, sync'te çakışmaz.
- En az bir Page her zaman bulunur (son sayfa silinemez).

## 5. Dışa aktarma biçimi (`tabora-export`)

Tek JSON (isteğe bağlı sıkıştırma/şifreleme), üst başlık:

```
format: "tabora-export"   formatVersion: 1   appVersion
exportedAt                 contains: [pages, groups, links, widgets, notes, todos, sessions, settings, themes, wallpapers(meta)]
```
Görseller: `wallpapers/` ile ZIP paket (JSON + dosyalar) ya da küçültülmüş base64 (ayara bağlı). Biçim **sürümlü ve geriye uyumlu**; JSON Schema repoda yayınlanır (Doküman 11).

## 6. Şema sürümü ve migrasyon

- `schemaVersion` tamsayı; her sürüm için **saf, test edilmiş** `up(n→n+1)` fonksiyonu.
- Migrasyon öncesi otomatik **yedek anlık görüntüsü**; başarısızlıkta geri dönüş ve kullanıcıya bildirim.
- İleri uyumluluk: bilinmeyen alanlar korunur (round-trip), yeni sürümden eski sürüme veri düşerse salt-okuma uyarısı.
- Eski Tabora'dan geçiş: ayrı **legacy importer** (mevcut depolama biçimi doğrulanınca belgelenir — bekleyen karar).

## 7. Çakışma çözümü (sync için)

- Alan düzeyinde **Last-Writer-Wins** (HLC zaman damgası) + yumuşak silme "tombstone".
- Sıralama için fractional index; liste çakışmaları CRDT gerektirmeden çözülür.
- Notlar (Markdown gövdesi) için P2'de metin birleştirme (3-yollu) ya da çakışma kopyası ("Not (çakışma 2026-…)") — veri kaybı yok ilkesi.
- Ayrıntı Doküman 09 §3.

## 8. Kapasite ve limitler

| Konu | Sınır (öneri) |
|------|---------------|
| Sayfa | 50 |
| Grup / sayfa | 100 |
| Link / grup | 500 |
| Toplam link | 10.000 |
| Duvar kağıdı (yüklenen) | 20 MB/görsel → 1920–2560 px WebP'ye küçültülür |
| Not | 200 KB |
| Dışa aktarma dosyası | tipik < 5 MB (görseller hariç) |

## 9. Uygulanan ilk model (v2)
`Page { id, name, items[] }`, `Item = Grup { kind:'group', title, view:'list'|'tiles', size, links[] } | Widget { kind:'widget', type, size, config }`, `Link { id, title, url, desc?, icon? }` (`icon`: emoji ya da küçük WebP data URL). Sıra dizideki sıradır (fractional index sync fazına bırakıldı). Eski `groups` biçimi ilk açılışta çevrilir ve yedeklenir.

`Item.span?` (1–8) serbest genişlik; `GroupItem.type?` kart başına kısmi yazı stili; `Settings.type` genel yazı stili. Yoksa eski davranış geçerli.
`Item.w?` (150–2400 px) piksel genişliği; varsa `span`/`size`'a üstündür.
`Settings.region` (mode, hour, date, week, unit) bölge ve biçim ayarı; `WidgetType` `calendar` eklendi (config boş).

**Parsel ızgarası (v3):** `Item.at = { c, r, w, h? }` (tamsayı hücre); eski `col, y, ox, w, span` yalnızca okunur ve göç eder, yazılmaz. `GroupItem.maxShown?` (1–50), `WidgetType` `search`. Çöp kutusu ayrı anahtarda: `trash:v1` = `TrashEntry[] { id, kind, at, title, data, from? }`.

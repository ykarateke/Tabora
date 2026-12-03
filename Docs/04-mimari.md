# 04 — Mimari

## 1. Genel bakış

Tabora **istemci taraflı** bir MV3 eklentisidir. Sunucu zorunlu değildir; yalnızca isteğe bağlı *Tabora Cloud* (Doküman 09) ayrı bir servis olarak eklenir.

```
┌─────────────────────────── Tarayıcı ───────────────────────────┐
│                                                                 │
│  New Tab Sayfası (UI)        Popup / Yan Panel      Options     │
│  chrome_url_overrides        (hızlı ekle)           (ayarlar)   │
│        │                          │                    │        │
│        └──────────┬───────────────┴────────────────────┘        │
│                   ▼                                             │
│            Çekirdek Katman (paylaşılan TS paketleri)            │
│   domain ─ store ─ search ─ i18n ─ theme ─ import/export        │
│                   │                                             │
│        ┌──────────┴───────────┐                                 │
│        ▼                      ▼                                 │
│  Depolama Katmanı       Service Worker (arka plan)              │
│  IndexedDB / storage     olaylar, alarmlar, context menu,       │
│  .local / .sync / OPFS   yedek zamanlayıcı, sync motoru         │
│                   │                                             │
│                   ▼  (opsiyonel, kullanıcı etkinleştirir)       │
│        Sync Adaptörleri: Dosya · WebDAV · Tabora Cloud          │
└─────────────────────────────────────────────────────────────────┘
```

## 2. Giriş noktaları (entrypoints)

| Giriş | Amaç | Not |
|-------|------|-----|
| `newtab` | Ana arayüz (`chrome_url_overrides.newtab`) | Tek sayfa; en kritik performans yolu |
| `background` (service worker) | Olay yönlendirme, alarm, yedek, sync, context menu, komut (command) | Durumsuz; uyanınca depodan okur |
| `popup` | "Bu sayfayı ekle", hızlı arama | Kısa ömürlü |
| `options` | Tam ayarlar (newtab içindeki panelle aynı bileşenler) | |
| `sidepanel` (P2) | Oturumlar/koleksiyonlar | Chromium `sidePanel` API |
| `content script` | **Yok** (varsayılan) | Gizlilik/izin minimizasyonu; yalnızca "sayfa meta" için isteğe bağlı |

Kısıt: Her eklenti yalnızca **bir** sayfayı (newtab/bookmarks/history) override edebilir; gizli pencerede newtab override çalışmaz (Chrome belgesi). İki eklenti newtab tanımlarsa Chromium'da *son kurulan/etkinleştirilen* kazanır, Firefox'ta ilki.

## 3. Katmanlar ve paketler (monorepo)

| Paket | Sorumluluk | Bağımlılık kuralı |
|-------|-----------|-------------------|
| `core/domain` | Varlık tipleri, doğrulama şemaları, saf iş mantığı (sıralama, birleştirme, dedupe) | Hiçbir şeye bağlı değil (saf) |
| `core/storage` | Depo arayüzü (`Repository`), IndexedDB sürücüsü, `storage` sürücüsü, migrasyonlar | domain |
| `core/search` | Bulanık arama indeksi, bang ayrıştırıcı, arama motoru şablonları | domain |
| `core/sync` | Değişiklik günlüğü (op-log), çakışma çözümü, adaptör arayüzü, şifreleme | domain, storage |
| `core/theme` | Tasarım belirteçleri (design tokens), tema motoru, kontrast hesabı | domain |
| `core/i18n` | Mesaj katalogları, çoğullama, tarih/saat biçim | – |
| `ui/components` | Paylaşılan UI bileşenleri (Card, LinkTile, Dialog, CommandPalette) | core/* |
| `widgets/*` | Her widget ayrı paket, kayıt sistemi ile yüklenir (lazy) | ui, core |
| `apps/extension` | Giriş noktaları, manifest üretimi, tarayıcı API köprüsü | hepsi |
| `apps/cloud` (P2) | Sync sunucusu (opsiyonel) | core/sync (paylaşılan tipler) |
| `apps/site` | Dokümantasyon + tanıtım + gizlilik politikası sayfası | – |

**Bağımlılık yönü:** `apps → ui/widgets → core`; `core` hiçbir zaman `apps`'e, `chrome.*`'a doğrudan bağlanmaz. Tarayıcı API'leri `core/platform` adaptörü arkasındadır (Chrome/Firefox/Safari farklarını gizler, test için sahte uygulanabilir).

## 4. Durum yönetimi ve veri akışı

- **Tek doğruluk kaynağı:** IndexedDB'deki kayıtlar.
- UI, bellek içi **reaktif depo** (store) tutar; depo yazmaları *optimistic* uygulanır, sonra kalıcılaştırılır (debounce 200–500 ms, `pagehide`'da zorunlu flush).
- Çoklu newtab sekmesi/popup arasında tutarlılık: `BroadcastChannel` + `storage.onChanged` ile değişiklik bildirimi; her pencere değişen kayıtları yeniden okur.
- Yazma işlemleri **op-log**'a (kısa değişiklik kaydı) da düşer → sync ve geri alma (undo) için ortak temel.
- Geri alma/yineleme: komut deseni, bellek içi yığın (oturum başına), kritik silmeler çöp kutusuna gider (kalıcı).

## 5. Başlangıç (cold start) stratejisi — performans

Yeni sekmenin hissedilen hızı mimarinin en önemli kısıtıdır.

1. **Kritik yol:** HTML iskeleti + satır içi minimum CSS (tema tokenları için son bilinen değerler `localStorage` benzeri senkron kaynaktan değil, **build-time varsayılan + hızlı `storage.local` okuması** ile).
2. **Anlık anlık görüntü (snapshot):** Son render edilen sayfa düzeni küçük bir "render snapshot" olarak saklanır; açılışta önce snapshot çizilir, sonra tam veri hidrate edilir (flaş yok).
3. **Lazy yükleme:** Widget'lar, ayar paneli, komut paleti, içe aktarma, sync → dinamik `import()`; ilk pakete girmez.
4. **Duvar kağıdı:** Önceden küçültülmüş (ör. 1920 px WebP/AVIF) + blur-up yer tutucu (küçük base64 hash); tam görsel `Blob URL` ile IndexedDB/OPFS'ten.
5. **Favicon:** Chrome `_favicon` API (yerel) → ağ isteği yok; Firefox için fallback (yerel önbellek + harf avatarı).
6. **Sanallaştırma:** 500+ link olan grup/sayfada yalnızca görünür kartlar render edilir.
7. **Çerçeve seçimi:** Küçük çalışma zamanı (Preact/Svelte sınıfı) — Doküman 11.

### Performans bütçesi

| Metrik | Bütçe |
|--------|-------|
| Çekirdek JS (gzip) | ≤ 150 KB (newtab ilk yük) |
| İlk anlamlı boyama | ≤ 150 ms soğuk / ≤ 80 ms sıcak (orta sınıf dizüstü) |
| Etkileşime hazır | ≤ 250 ms |
| Komut paleti ilk sonuç | ≤ 50 ms (5.000 öğe) |
| Depolama okuma (tüm sayfa) | ≤ 30 ms |

CI'da paket boyutu ve Lighthouse/ölçüm betikleriyle **regresyon kapısı** (Doküman 12).

## 6. Arka plan (Service Worker) tasarımı

- MV3 SW kısa ömürlüdür: **durum bellekte tutulmaz**; her olayda gerekli veriyi depodan okur.
- Görevler: `commands` kısayolları, `contextMenus` ("Tabora'ya ekle"), `alarms` (yedek, sync, RSS yenileme), `runtime.onInstalled` (migrasyon/onboarding), mesaj yönlendirme.
- Uzun işler (sync, içe aktarma) parçalara bölünür, ilerleme `storage.session`'da tutulur; SW sonlansa devam edebilir (idempotent adımlar).
- Ağ istekleri yalnızca kullanıcı etkinleştirdiği özelliklerde yapılır.

## 7. Platform adaptörü

`core/platform` şu arayüzleri sunar: `tabs`, `bookmarks`, `history`, `topSites`, `sessions`, `storage`, `alarms`, `permissions`, `commands`, `sidePanel`, `favicon`, `i18n`. Her biri:
- Tarayıcıya göre gerçek uygulama (Chrome/Firefox/Safari),
- Yetenek tespiti (`isSupported()`), yoksa özellik gizlenir/zarifçe düşer,
- Test için bellek içi sahte (mock).

## 8. Genişletilebilirlik

### Widget kayıt sistemi (P1)
Her widget bir **manifest** (id, ad, boyut sınırları, ayar şeması, izinler) + bileşen sunar. Çekirdek yalnızca kayıt tablosunu bilir. Yerleşik widget'lar aynı arayüzü kullanır → dahili test = 3. parti uyumluluğu.

### Üçüncü taraf widget SDK (P3, keşif)
- Çalışma ortamı: **sandboxed iframe** (`sandbox` sayfası, `postMessage` köprüsü), eklenti CSP'sine aykırı uzaktan kod **yok** (MV3 uzaktan kod yasağı): widget paketi eklentiye dahil ya da kullanıcı tarafından yerel dosya olarak yüklenir.
- Köprü API'si: yalnızca bildirilmiş izinler (depolama alanı, ağ alan adı listesi).
- Güvenlik modeli ve inceleme süreci Doküman 09'da.

## 9. Hata yönetimi ve dayanıklılık

- Tüm depo yazmaları **işlem (transaction)** içinde; başarısızlıkta UI geri alır ve bildirim gösterir.
- Başlangıçta **bütünlük kontrolü**: şema sürümü, referans bütünlüğü (grup→sayfa, link→grup). Bozuksa son sağlam otomatik yedeğe dönme önerilir.
- Sürümlü **migrasyon zinciri** (Doküman 05 §6), her adım test edilmiş ve geri alınabilir yedekle çalışır.
- Kullanıcıya görünür hata yerine güvenli varsayılan; ayrıntı yalnızca yerel "tanılama" ekranında (kopyala-yapıştır raporu, otomatik gönderim yok).

## 10. Güvenlik mimarisi (özet)

- Extension pages CSP: yalnızca `script-src 'self'` (+ gerekirse `wasm-unsafe-eval`), satır içi script yok.
- Kullanıcı girdisi (başlık, URL, not Markdown, özel CSS, içe aktarılan dosya) **doğrulanır/temizlenir**; Markdown render'ı sanitize eder.
- URL izin listesi şemaları: `http`, `https`, `mailto`, `tel`, `chrome://`/`about:` (tarayıcıya özgü, açma yalnızca `tabs.create` ile). `javascript:`/`data:` reddedilir.
- Kriptografi: Web Crypto (AES-GCM, PBKDF2/Argon2id WASM) — kendi kripto yazılmaz.
Ayrıntı: Doküman 09.

## 11. Gözlemlenebilirlik

- Varsayılan: **telemetri yok**.
- Yerel tanılama: sürüm, depolama boyutu, son hata günlüğü (halka tampon, 100 kayıt), kullanıcı kopyalayıp issue'ya yapıştırır.
- Opt-in anonim hata raporu (P2): kendi kendine barındırılan veya gizlilik-dostu uç nokta; kişisel veri/URL içermez.

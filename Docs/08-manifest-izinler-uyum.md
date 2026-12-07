# 08 — Manifest, İzinler ve Tarayıcı Uyumu

## 1. Manifest (MV3) ilkeleri

- Yalnızca **Manifest V3**; MV2 mağazalarda kabul edilmiyor.
- Newtab: `chrome_url_overrides: { newtab: "<paket içi HTML>" }`. Dosya pakete dahil olmalı; **uzaktan URL verilemez** (MDN). Yalnızca bir sayfa override edilebilir.
- Arka plan: `background.service_worker` (Chromium), Firefox'ta `background.scripts` (event page) — derleyici hedefe göre üretir.
- CSP (extension_pages): varsayılan `script-src 'self'` yeterli; **uzaktan kod, `unsafe-eval`, inline script/hash yok**. WASM gerekirse yalnızca `wasm-unsafe-eval` (`script-src` veya `worker-src` altında, `extension_pages` anahtarında).
- Sürüm numaralandırma: SemVer (mağaza 4 parçalı sayıya çevirir), `version_name` ile etiket.
- `minimum_chrome_version` belirlenir (kullanılan API'lere göre).
- `default_locale` + `_locales` (mağaza adı/açıklaması çevirileri).

## 2. İzin matrisi (en az ayrıcalık)

| İzin | Tür | Neden | Ne zaman istenir |
|------|-----|-------|------------------|
| `storage` | zorunlu | Ayarlar/render snapshot | Kurulumda |
| `unlimitedStorage` | zorunlu | Duvar kağıdı/IndexedDB kotası | Kurulumda (kurulum uyarısı vermez; gerekçesi mağaza notunda) |
| `favicon` | zorunlu *(veya optional)* | Yerel favicon (`_favicon`) — ağ isteği olmadan | `tabs` ile birlikte uyarı tetiklemez; tek başına uyarı verir → değerlendirilecek |
| `alarms` | zorunlu | Yedek/sync/yenileme zamanlayıcıları | Kurulumda |
| `contextMenus` | zorunlu | "Tabora'ya ekle" | Kurulumda |
| `activeTab` | zorunlu | Popup'tan geçerli sekmeyi ekleme | Kullanıcı eylemiyle |
| `bookmarks` | **optional** *(uygulandı)* | Ayarlar > Veri > "Yer imlerini içe aktar"; okuma yalnızca kullanıcı tıklayınca, bir kez izin istenir | `optional_permissions`; ağ isteği yok, yalnızca ekleme yapar |
| `history` | **optional** | Palet kaynağı | Aynı |
| `topSites` | **optional** | "Sık kullanılanlar" önerisi | Aynı |
| `tabs` | **optional** | Oturum kaydet/geri yükle, sekme arama | Aynı |
| `sessions` | optional | Son kapatılanları geri aç önerisi | P3 |
| `notifications` | optional | Pomodoro/hatırlatıcı | Widget açınca |
| `geolocation` | optional (web API izni) | Hava durumu | Widget ayarında |
| `sidePanel` | zorunlu (P2) | Oturumlar paneli | – |
| **host izinleri** | **optional_host_permissions** | RSS/hava/ICS/başlık çekme: yalnızca kullanıcının eklediği alan adı | Kaynak eklenince, alan adı bazlı |

Kurallar:
1. `<all_urls>` / `*://*/*` **zorunlu host izni hiçbir zaman istenmez.**
2. Her *optional* izin için UI'da "ne için / neyi görürüz / reddedersem ne olur" açıklaması.
3. İzin reddi = özellik kapalı, hata yok.
4. Her yeni izin yayın notunda duyurulur; izin artışı otomatik güncellemeyi durdurduğundan **dikkatle** yapılır.
5. İzin gerekçeleri `PERMISSIONS.md` ve mağaza "izin gerekçesi" alanlarında tutulur.

## 3. Favicon stratejisi

- **Chromium:** `chrome-extension://<id>/_favicon/?pageUrl=…&size=…` — yerel tarayıcı önbelleği, harici istek yok. `favicon` izni gerekir; uyarı davranışı yukarıdaki tabloda. İçerik betiğinde kullanılacaksa `web_accessible_resources`'a `_favicon/*` eklenir (Tabora'da content script yok).
- **Firefox:** eşdeğer yerel API sınırlı → yerel önbellek + harf/renk avatarı; ağdan favicon çekme **kullanıcı seçeneği** (alan adı üçüncü tarafa gider; uyarı gösterilir).
- Özel ikon: emoji / yüklenen görsel / harf avatarı her tarayıcıda çalışır.
- Yerel ikon yoksa (ya da `_favicon` yer tutucu küre döndürürse) **varsayılan açık** bir yedek yol: `icons.duckduckgo.com/ip3/<host>.ico` (`host_permissions`, yalnızca bu adres). Yalnızca host adı gider, host başına bir kez, sonuç 48 px PNG olarak önbelleğe alınır; yerel ağ adları gönderilmez. Ayarlar > Veri'den kapatılır. Google s2 vb. kullanılmaz.
- Yedek (v3) kullanılan host'ların ikonlarını da taşır; yeni bilgisayara geri yüklemede ağ gerekmez.

## 4. Newtab odak ve davranış kısıtları

- Chromium yeni sekmede klavye odağını **adres çubuğuna** verir; eklenti sayfası `autofocus` ile bunu ezemez (Chrome tavsiyesi: sayfayı hızlı/küçük tut ve bu davranışı kabul et). Tabora `/` tuşu ve tıklama ile arama alanına geçişi sağlar.
- Gizli (incognito) pencerede newtab override **çalışmaz** → tarayıcı varsayılan sayfası görünür.
- Çakışma: birden çok newtab eklentisi → Chromium'da **son kurulan/etkinleştirilen** kazanır; Firefox'ta ilk. Onboarding/SSS'te bu bilgi yer alır, "Neden Tabora açılmıyor?" tanılama ekranı eklenir.
- Tarayıcı ilk açılış/ana sayfa davranışı ve "yeni sekme" kısayolları tarayıcı ayarlarından bağımsızdır.

## 5. Tarayıcı destek matrisi

| Tarayıcı | Durum | Notlar |
|----------|:----:|--------|
| Chrome | **Birincil** | `_favicon`, `sidePanel`, `storage.sync` tam |
| Brave | **Birincil** | Chromium tabanlı; Chrome Web Store eklentileri çalışır; Brave Shields ağ isteklerini engelleyebilir → ağlı widget'larda hata dayanıklılığı; Brave'in kendi newtab ayarı ile çakışma SSS'te |
| Edge | **Birincil** | Edge Add-ons mağazasına ayrı yayın; aynı paket |
| Firefox | **İkincil (v1.0 hedef)** | `chrome_url_overrides` destekli; `sidePanel` yok (`sidebar_action`); `_favicon` yok; background event page; `browser_specific_settings.gecko.id` zorunlu; çoklu newtab çakışmasında ilk kazanır |
| Safari | Faz 4 | Xcode "Web Extension" dönüştürücüsü, Apple Developer hesabı; kısıtlar ayrıca değerlendirilecek |
| Opera/Vivaldi/Arc | En iyi çaba | Chromium uyumu; ayrı test yok |
| Mobil | Hedef dışı | Chrome Android eklenti desteklemez; Firefox Android faz kararı |

Brave notu: Brave, Chrome Web Store eklentilerini destekler; MV3 geçişi Brave Shields'i etkilemez ancak eklenti **MV3 olmalıdır**.

## 6. Yetenek tespiti ve zarif düşüş

Çalışma zamanında `platform.supports(feature)` ile: `favicon`, `sidePanel`, `sync`, `fileSystemAccess`, `bookmarks` vb. Desteklenmeyen özellik UI'dan gizlenir (devre dışı değil, yoksa "Bu tarayıcıda yok" notu ayarlarda). Tarayıcıya özgü kod yalnızca `core/platform` içinde.

## 7. Çok-tarayıcı derleme

Tek kaynak → hedef bazlı manifest üretimi (Chrome/Edge/Firefox/Safari). Manifest alan farkları derleyici katmanında çözülür; geliştirici elle manifest yazmaz. Detay: Doküman 11. Tarayıcı farkları için referans: MDN "Chrome incompatibilities".

## 8. Mağaza bildirimleri (veri/izin)

- Tek amaç (single purpose): *"Yeni sekmeyi kişiselleştirilebilir başlangıç sayfasına çevirmek"*; widget'lar, oturumlar ve arama bu amacın parçası olarak anlatılır.
- Veri kullanımı beyanı: varsayılanda **hiçbir veri toplanmaz**; opsiyonel özelliklerde (hava, RSS, Cloud) hangi veri nereye gider açıkça yazılır (Doküman 09 §6).

| `activeTab` | zorunlu *(uygulandı)* | Hızlı kaydet popup'ı: yalnızca tıklama/kısayolda açık sekmenin adı ve adresi | Uyarı tetiklemez; kalıcı sekme erişimi yok |

# 03 — Ürün Gereksinimleri (PRD)

Öncelik: **P0** = MVP şart, **P1** = v1.0, **P2** = v1.x, **P3** = sonra/keşif.
Kimlikler (`F-xx`) diğer dokümanlarda referans olarak kullanılır.

## 1. Çekirdek: Sayfalar, Grup ve Linkler

| ID | Gereksinim | Öncelik | Kabul kriteri |
|----|-----------|:------:|---------------|
| F-01 | Çoklu **sayfa** (workspace): oluştur, yeniden adlandır, sırala, sil, çoğalt | P0 | Sayfa sekmeleri sürükle-bırakla sıralanır; silme geri alınabilir (undo 10 sn) |
| F-02 | Sayfa içinde **grup (kart)**: oluştur, ad, renk/ikon, daralt/genişlet, sil | P0 | Grup başına sınırsız link; daraltma durumu kalıcı |
| F-03 | **Link**: başlık, URL, ikon (favicon/emoji/özel), açıklama, etiketler | P0 | URL doğrulanır; geçersiz şema reddedilir (`javascript:` yasak) |
| F-04 | Link/grup **sürükle-bırak** (grup içi, gruplar arası, sayfalar arası) | P0 | Klavye ile de taşınabilir (a11y) |
| F-05 | Yerleşim: **masonry** (otomatik) ve **ızgara/serbest** mod, sütun sayısı ayarı | P1 | 1–8 sütun; pencere boyutuna duyarlı |
| F-06 | Link tıklama davranışı: aynı sekme / yeni sekme / arka plan; orta tık, Ctrl/Cmd | P0 | Varsayılan aynı sekme |
| F-07 | Çoklu seçim, toplu taşı/sil/etiketle | P1 | Shift/Cmd seçim |
| F-08 | Link **etiketleri** ve etiket bazlı filtre | P1 | Etiket otomatik tamamlama |
| F-09 | Link **sağlık kontrolü** (404/yönlendirme tespiti, isteğe bağlı) | P3 | Yalnızca kullanıcı tetiklerse, optional host izni ile |
| F-10 | **Çöp kutusu** (30 gün geri alma) | P1 | Silinen öğeler geri yüklenebilir |
| F-11 | Yinelenen link tespiti ve birleştirme | P2 | İçe aktarmada uyarı |

## 2. Arama ve Komut Paleti

| ID | Gereksinim | Öncelik | Kabul kriteri |
|----|-----------|:------:|---------------|
| F-20 | Arama kutusu + **arama motoru seçimi** (Google, DuckDuckGo, Brave, Bing, Kagi, özel URL şablonu) | P0 | `{q}` şablonu; Türkçe karakter doğru kodlanır |
| F-21 | **Bang kısayolları** (`g sorgu`, `yt sorgu`, `gh sorgu`), kullanıcı tanımlı | P1 | Önek tablosu ayarlanabilir |
| F-22 | **Komut paleti** (`Ctrl/Cmd+K` veya `/`): Tabora linkleri, sayfalar, ayarlar anında aranır (bulanık eşleşme) | P1 | 5.000 linkte < 50 ms sonuç |
| F-23 | Palet kaynakları (opsiyonel izinle): yer imleri, geçmiş, açık sekmeler, en çok ziyaret edilenler | P2 | Her kaynak ayrı izin; reddedilirse sessizce devre dışı |
| F-24 | Arama önerileri (arama motoru öneri API'si) — varsayılan **kapalı** | P2 | Açıkça etkinleştirilir; gizlilik uyarısı |
| F-25 | Palet eylemleri: tema değiştir, sayfa değiştir, grup ekle, dışa aktar | P2 | Eylem kayıt sistemi |
| F-26 | Adres çubuğu odağı: sayfa yüklenince odak adres çubuğunda kalır, arama kutusu `/` ile açılır | P0 | Chrome kısıtına uyumlu (bkz. Doküman 08) |

## 3. Widget'lar

| ID | Widget | Öncelik | Not |
|----|--------|:------:|-----|
| F-30 | Saat / tarih (12/24 s, saat dilimi, çoklu saat dilimi) | P1 | Yerel, ağ gerektirmez |
| F-31 | Selamlama + kullanıcı adı | P1 | |
| F-32 | **Yapılacaklar** (liste, öncelik, bitiş tarihi) | P1 | Yerel; çoklu liste |
| F-33 | **Notlar** (Markdown, hızlı not) | P1 | Otomatik kaydet |
| F-34 | Hava durumu | P2 | Konum izni opsiyonel; manuel şehir; sağlayıcı: Open-Meteo (anahtarsız) |
| F-35 | Takvim (yaklaşan etkinlikler) | P2 | ICS URL ile salt-okur; OAuth yok (gizlilik) |
| F-36 | Pomodoro / odak zamanlayıcı | P1 | Bildirim izni opsiyonel |
| F-37 | Günün sözü | P2 | Yerel yerleşik küme, ağ yok |
| F-38 | RSS / haber akışı | P2 | Optional host izni; arka plan önbellek |
| F-39 | Hesap makinesi / birim çevirici | P3 | |
| F-40 | Sayaçlar (geri sayım, alışkanlık takibi) | P2 | |
| F-41 | GitHub / servis durumu widget'ları (genel API) | P3 | Anahtar yerel saklanır |
| F-42 | Widget **yerleşimi** ve ayar paneli, sayfa bazlı | P1 | Widget'lar grup gibi sürüklenir |
| F-43 | Widget **SDK** (3. parti widget — manifest tabanlı, sandbox iframe) | P3 | Bkz. Doküman 04 §8 |

## 4. Sekme ve Oturum Yönetimi

| ID | Gereksinim | Öncelik | Kabul kriteri |
|----|-----------|:------:|---------------|
| F-50 | Açık sekmeleri **oturum olarak kaydet** (pencere/ sekme grupları) | P1 | `tabs` izni opsiyonel; kayıt sonrası sekmeleri kapatma seçeneği |
| F-51 | Oturumu geri yükle (tümü / seçili / yeni pencerede) | P1 | |
| F-52 | Oturumları koleksiyonlara düzenle, sayfaya link olarak ekle | P2 | |
| F-53 | Yinelenen sekmeleri tespit et / kapat | P2 | |
| F-54 | Otomatik oturum anlık görüntüsü (günlük, opt-in) | P3 | |
| F-55 | Sekme arama (palet içinde) ve sekmeye geç | P2 | |

## 5. Görünüm ve Kişiselleştirme

| ID | Gereksinim | Öncelik | Kabul kriteri |
|----|-----------|:------:|---------------|
| F-60 | **Duvar kağıdı**: yerleşik galeri, kendi yüklediğin görsel, düz renk/gradyan, günlük değişen, Unsplash/Bing (opsiyonel, ağ) | P0 (galeri+yükleme) | Yüklenen görsel yerelde (IndexedDB/OPFS) saklanır; büyük görsel küçültülür |
| F-61 | Duvar kağıdı efektleri: blur, karartma, parlaklık, **otomatik kontrast** | P1 | Kart metni WCAG AA kontrastı sağlar |
| F-62 | **Tema**: açık/koyu/sistem, vurgu rengi, kart cam efekti (blur/opaklık), köşe yarıçapı, font, boyut | P0 (açık/koyu+cam) | Anlık önizleme |
| F-63 | Tema **paketleri** (JSON) içe/dışa aktarma ve paylaşma | P2 | Şema doğrulamalı |
| F-64 | Sayfa bazlı tema/duvar kağıdı | P1 | |
| F-65 | Özel CSS (gelişmiş kullanıcı) | P2 | Yalnızca kendi sayfasına, sanitize, açma/kapama anahtarı |
| F-66 | Animasyon azaltma (`prefers-reduced-motion`) | P0 | |
| F-67 | İkon paketi seçimi (favicon / monokrom / emoji) | P1 | |

## 6. Veri: Yedek, İçe/Dışa Aktarma, Sync

| ID | Gereksinim | Öncelik | Kabul kriteri |
|----|-----------|:------:|---------------|
| F-70 | Tam **dışa aktarma** (JSON, tek dosya, sürümlü şema) | P0 | Round-trip testi %100 |
| F-71 | **İçe aktarma**: Tabora JSON, tarayıcı yer imi HTML, Toby, Raindrop CSV/HTML, Tabliss/Bonjourr JSON, OPML(RSS) | P1 | Önizleme + çakışma çözümü |
| F-72 | Otomatik yerel yedekler (son N adet, IndexedDB'de) | P1 | Geri yükleme tek tık |
| F-73 | **Tarayıcı sync** (`storage.sync`) ile yalnızca ayarlar/küçük meta | P1 | Kota aşımı yönetimi (bkz. Doküman 05) |
| F-74 | **Dosya/klasör sync** (kullanıcı seçtiği dosya, ör. iCloud/Dropbox klasörü) — File System Access | P2 | Chromium'a özgü |
| F-75 | **Tabora Cloud** (opsiyonel hesap, uçtan uca şifreli sync) | P2 | Bkz. Doküman 09/10 |
| F-76 | WebDAV / S3 uyumlu özel sunucuya sync (self-host) | P3 | E2EE |
| F-77 | Sürüm geçmişi / çakışma çözümü (CRDT/LWW) | P2 | Bkz. Doküman 09 |

## 7. Ayarlar, Onboarding, Erişilebilirlik, i18n

| ID | Gereksinim | Öncelik |
|----|-----------|:------:|
| F-80 | Ayarlar paneli (sağ alt ⚙): Genel, Görünüm, Arama, Widget, Veri, Gelişmiş, Hakkında | P0 |
| F-81 | İlk kurulum **onboarding**: tarayıcı yer imlerinden başlangıç grupları öner (izinli), şablonlar (Geliştirici, Tasarımcı, Öğrenci…) | P1 |
| F-82 | **Çoklu dil**: TR, EN ilk; topluluk çevirileri (Weblate/Crowdin ya da dosya tabanlı) | P0 (TR+EN) |
| F-83 | **Klavye kısayolları** (tam liste, özelleştirilebilir) | P1 |
| F-84 | Ekran okuyucu etiketleri, odak yönetimi, yüksek kontrast modu | P0 |
| F-85 | Kilit / **gizli sayfa** (PIN ile; yerel gizleme, şifreleme değil — açıkça belirtilir) | P3 |
| F-86 | Görünüm modları: sade (yalnızca arama), odak (yalnızca widget) | P2 |
| F-87 | İsteğe bağlı **anonim hata raporu** (varsayılan kapalı) | P2 |

## 8. Gelişmiş / Keşif (P3)

| ID | Gereksinim |
|----|-----------|
| F-90 | Kullanıcı kendi API anahtarıyla **AI asistanı** (link öner, grup özetle) — yerel anahtar, 3. tarafa veri yalnızca kullanıcı eylemiyle |
| F-91 | Tarayıcı içi **tarayıcı eklentisi köprüsü** (yan panel, popup hızlı ekle: "bu sayfayı Tabora'ya ekle") — P1 olarak popup/bağlam menüsü |
| F-92 | Paylaşılabilir **salt-okur sayfa** (dışa aktarılmış statik HTML) |
| F-93 | Ekip/paylaşımlı sayfalar (Cloud, ücretli olabilir) |
| F-94 | Widget mağazası / topluluk galerisi |

> **F-91 notu:** "Sayfaya ekle" (araç çubuğu popup'ı + sağ tık menüsü) MVP'ye yakın tutulmalı; kullanıcı link ekleme sürtünmesini en çok burada hisseder. Öncelik: **P1**.

## 9. Fonksiyonel olmayan gereksinimler (NFR)

| ID | Gereksinim | Hedef |
|----|-----------|-------|
| N-01 | Performans | İlk boyama < 150 ms soğuk; ana paket (JS) ≤ 150 KB gzip çekirdek |
| N-02 | Bellek | Sekme başına < 60 MB (1.000 link, duvar kağıdı dahil) |
| N-03 | Çevrimdışı | %100 çalışır (isteğe bağlı ağ özellikleri hariç) |
| N-04 | Gizlilik | Varsayılan sıfır giden istek (favicon dahil yerel `_favicon` API) |
| N-05 | Güvenlik | MV3 CSP, `unsafe-eval` yok, tüm girdi doğrulama |
| N-06 | Uyumluluk | Chrome ≥ son 2 ana sürüm, Edge, Brave, Firefox ESR+, Safari (faz 4) |
| N-07 | Erişilebilirlik | WCAG 2.2 AA |
| N-08 | Ölçek | 50 sayfa, 500 grup, 10.000 link sorunsuz |
| N-09 | Dayanıklılık | Depolama bozulmasında otomatik yedekten kurtarma |
| N-10 | Bakım | %80+ çekirdek mantık test kapsamı, CI'da zorunlu |

## 10. MVP kesiti (v0.1 → v1.0)

**v0.1 (MVP):** F-01–F-04, F-06, F-20, F-26, F-60 (galeri+yükleme), F-62 (açık/koyu+cam), F-66, F-70, F-80, F-82 (TR/EN), F-84.
**v1.0:** + F-05, F-07, F-08, F-10, F-21, F-22, F-30–F-33, F-36, F-42, F-50, F-51, F-61, F-64, F-67, F-71, F-72, F-73, F-81, F-83, F-91.
Ayrıntı: [Doküman 14](14-yol-haritasi.md).

# 13 — Yayın ve Mağaza Süreci

## 1. Dağıtım kanalları

| Kanal | Hedef | Not |
|-------|-------|-----|
| Chrome Web Store | Chrome + Brave + Opera/Vivaldi kullanıcıları | Brave, Chrome Web Store eklentilerini kullanır → ayrı Brave mağazası yok |
| Microsoft Edge Add-ons | Edge | Aynı paket, ayrı yayın hesabı |
| Firefox (AMO) | Firefox | Gecko ID, kaynak kodu gönderimi (derlenmiş paket için inceleme), ayrı derleme |
| Safari (Faz 4) | macOS/iOS Safari | Xcode dönüştürücü, Apple Developer üyeliği, App Store |
| GitHub Releases | Elle yükleme, denetlenebilir | İmzalı/ checksum'lı zip |
| Kaynaktan derleme | Geliştiriciler | `pnpm build` belgeli |

## 2. Hesaplar ve hazırlık

- Chrome Web Store geliştirici hesabı (tek seferlik kayıt ücreti), 2FA, **grup yayıncısı** (tek kişiye bağımlılık yok).
- Edge Partner Center, AMO hesabı, (ileride) Apple Developer.
- Hesap güvenliği: donanım anahtarı 2FA, yedek kurtarma, yayın yetkilerinin sınırlı dağıtımı.
- Alan adı + site: tanıtım, gizlilik politikası, Limited Use beyanı, destek/SSS, sürüm notları.

## 3. Mağaza kaydı (listing) içeriği

| Öğe | Gereksinim |
|-----|-----------|
| Ad / kısa açıklama | "Tabora — Yeni Sekme Başlangıç Sayfası" benzeri; anahtar kelime doldurma yok |
| Ayrıntılı açıklama | Özellikler, gizlilik duruşu, izinlerin nedenleri, **ücretli Cloud varsa açıklaması** |
| Ekran görüntüleri | 1280×800 (5 adet): ana ekran, palet, widget'lar, tema galerisi, oturumlar; TR + EN |
| Tanıtım videosu | İsteğe bağlı |
| İkonlar | 16/32/48/128; mağaza ikonu 128 (+ küçük/büyük promosyon karoları) |
| Kategori | Üretkenlik |
| Gizlilik alanları | Tek amaç, izin gerekçeleri, veri kullanımı beyanları (Doküman 09 §6), gizlilik politikası URL |
| Destek URL | GitHub Issues / site |
| Çeviriler | `_locales` ile ad/açıklama TR, EN (+ topluluk) |

İzin gerekçeleri (örnek metin) `PERMISSIONS.md`'den kopyalanır ve her izin için kısa/dürüst açıklama içerir. Mağaza incelemesinde en sık takılma noktası **gereksiz izin** ve **belirsiz tek amaç**tır.

## 4. Sürümleme ve yayın akışı

1. `main` kararlı; özellikler PR ile.
2. Changesets ile sürüm notu → `CHANGELOG.md`.
3. Etiket (`vX.Y.Z`) → CI tüm hedefleri derler, testleri koşar, zip'leri üretir, checksum + (mümkünse) imza ekler, GitHub Release'e koyar.
4. **Mağazaya yükleme** CI'dan (API) hazırlanır ancak **insan onayıyla** gönderilir.
5. Aşamalı yayın (staged rollout): Chrome'da %5–10 → izleme → %100.
6. Kritik hata → hızlı yama sürümü; geri alma = bir önceki sürümü yeniden yayınlamak (mağazalar doğrudan geri alma sunmaz, bu yüzden **geriye uyumlu migrasyon** önemlidir).

## 5. Sürüm kanalları

- **Stable** (mağaza), **Beta** (ayrı mağaza kaydı / GitHub pre-release), **Nightly** (yalnızca GitHub, geliştiriciler).
- Beta kullanıcıları veri yedeği alması konusunda uyarılır.

## 6. Güncelleme ve veri güvenliği

- Güncelleme sonrası şema migrasyonu otomatik yedekle çalışır (Doküman 05 §6).
- Yeni **izin** ekleyen sürümler tarayıcıda kullanıcıdan onay isteyebilir ve güncellemeyi duraklatabilir → izin artışı yalnızca zorunluysa; mümkünse *optional permission*.
- "Yenilikler" kartı ilk açılışta (kapatılabilir).

## 7. İnceleme ve reddedilme riskleri

| Risk | Önlem |
|------|-------|
| Belirsiz tek amaç | Açıklamada net tek amaç cümlesi |
| Gereksiz izin | Optional izin, gerekçe metni |
| Uzaktan kod şüphesi | Tüm kod pakette; widget SDK yerel |
| Gizlilik beyanı uyumsuzluğu | Beyan ↔ gerçek davranış çapraz kontrol (CI'da "ağ istekleri" testi) |
| Ücretli özellik açıklanmamış | Listing'e Cloud notu |
| Anahtar kelime spam | Doğal açıklama |
| Yanıltıcı görseller | Gerçek ekran görüntüleri |

## 8. Marka ve topluluk

Marka politikası (ad/logo kullanımı), resmî kanallar (site, GitHub, Discord/Matrix), sürüm duyuruları (blog/changelog, sosyal), geri bildirim formu (mağaza yorumlarına yanıt süreci).

## 9. Destek süreci

SSS ("Tabora neden açılmıyor?", çakışan newtab eklentileri, gizli pencere, Brave ayarları), GitHub Issues şablonları (hata/özellik), tanılama çıktısı kopyalama, öncelik etiketleri, hedef yanıt süresi (örn. 7 gün).

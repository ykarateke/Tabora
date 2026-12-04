# 07 — UI/UX Spesifikasyonu

Referans: mevcut ekran görüntüsü (cam kartlar, sakin tipografi, geniş boşluk). Hedef: bu dili **korumak** ve sistemleştirmek.

## 1. Bilgi mimarisi (ekran haritası)

```
Yeni Sekme
 ├─ Üst şerit (tek satır): [Sayfa hapı: sekmeler + ＋]   [Arama hapı: büyüteç · Ara… · motor rozeti]   [boş]
 ├─ İçerik alanı: Gruplar (kartlar) + Widget'lar
 ├─ Sağ alt: [☰ menü: Düzenle · Grup ekle · Sayfa ekle · Sayfayı sil] [⚙ ayarlar]; düzenleme açıkken alt ortada 'Bitti' hapı
 ├─ Komut Paleti (kaplama)
 ├─ Ayarlar paneli (yan çekmece / tam ekran)
 ├─ İçe/Dışa aktarma sihirbazı
 ├─ Oturumlar paneli
 └─ Onboarding (ilk açılış)
Popup: [Sayfaya ekle][Oturumu kaydet][Aç]
```

## 2. Yerleşim sistemi

- **Kap genişliği:** maks. 2000 px, yan boşluk `clamp(20px, 5vw, 108px)`; geniş ekranda 5 sütun. Selamlama/tarih yok (kaldırıldı).
- **Sütunlar:** 1–8 (varsayılan: genişliğe göre otomatik, kart min. 260 px).
- **Boşluk ölçeği:** 4 px tabanlı (4, 8, 12, 16, 24, 32, 48).
- **Kart:** yarıçap 16 px, iç boşluk 16–20 px, başlık 16/600, link 14/500, link satır yüksekliği 32–36 px (dokunmatik ≥ 44 px hedefi için "geniş" yoğunluk).
- **Yoğunluk modları:** Rahat · Normal · Sıkı (link satır yüksekliği/yazı boyutu).
- **Duyarlı:** < 700 px tek sütun; ≥ 700 iki; ≥ 1000 üç+; widget'lar ızgarada akar.

## 3. Görsel dil

| Belirteç | Açık | Koyu |
|----------|------|------|
| Yüzey (cam) | beyaz %55–70 + blur 16–24 px | siyah/lacivert %40–60 + blur 16–24 px |
| Metin | #1B1B1B | #F2F2F2 |
| İkincil metin | #5B5B5B | #B5B5B5 |
| Vurgu | kullanıcı seçimi (varsayılan sıcak bej/kahve — mevcut duvar kağıdı uyumlu) | aynı |
| Kenarlık | 1 px, %8–12 opaklık | 1 px, %12–16 |
| Gölge | yumuşak, 0 8 24 / %8 | 0 8 24 / %30 |

- Cam efekti `backdrop-filter`; desteklemeyen ortamda opak yüzeye düşer.
- Tipografi: sistem yazı tipi yığını (hızlı, Türkçe karakter tam), isteğe bağlı bir adet gömülü okunaklı font (alt kümelendirilmiş, ≤ 60 KB).
- İkon: tek bir tutarlı set (satır içi SVG sprite), 16/20/24 px.

## 4. Etkileşim

- **Sürükle-bırak:** tutamaç görünür (hover), sürükleme sırasında gölge + yer tutucu, bırakma animasyonu ≤ 150 ms; klavye alternatifi zorunlu.
- **Hover/odak:** link satırında hafif yüzey, odak halkası 2 px vurgu rengi (her zaman görünür, yalnızca klavye modunda değil de `:focus-visible`).
- **Geri bildirim:** işlem sonrası alt ortada "toast" (undo düğmeli, 6–10 sn).
- **Boş durumlar:** ilk grup için çağrı kartı ("İlk grubunu oluştur" + şablonlar).
- **Mikro-animasyonlar:** 120–200 ms, `prefers-reduced-motion` altında kapalı.
- **Bağlam menüsü:** sağ tık ve "⋯" düğmesi (dokunmatik/a11y için).
- **Düzenleme modu:** ayarlardan veya `E` ile açılır; yerleşim/silme tutamaçları yalnızca bu modda belirir (yanlışlıkla taşımayı önler). Varsayılanda sürükleme için kısa basılı tutma eşiği.

## 5. Erişilebilirlik (WCAG 2.2 AA)

- Kontrast: metin ≥ 4.5:1, büyük metin/ikon ≥ 3:1 — **duvar kağıdı üstünde bile**: motor, kart arkasındaki ortalama parlaklığa göre cam opaklığını artırır; ayarlarda "Okunabilirliği zorla" seçeneği.
- Tam klavye gezinme: sekme sırası mantıklı, `Tab`/ok tuşları, sürükle-bırak klavye modu, odak tuzağı yalnızca modallarda.
- Ekran okuyucu: kartlar `region`/başlık, linkler gerçek `<a>`, canlı bölge (`aria-live`) ile toast/undo duyuruları, sürükleme durumu duyurulur.
- Hedef boyutu ≥ 24×24 CSS px (WCAG 2.2 2.5.8).
- Hareket azaltma, yüksek kontrast ve yazı boyutu ölçekleme (%80–150).
- Renk tek başına bilgi taşımaz (grup rengi + ikon/etiket).

## 6. Uluslararasılaştırma (i18n/l10n)

- Başlangıç dilleri: **Türkçe, İngilizce**. Mesajlar anahtar tabanlı, ICU çoğul/seçim biçimi.
- Tarayıcı `i18n` (`_locales`) mağaza metni için; uygulama içi katalog çalışma zamanı dil değişimi için (uzantı yeniden başlatmadan).
- Tarih/sayı/saat: `Intl` API. RTL desteği (Arapça/İbranice) için mantıksal CSS özellikleri (`margin-inline`) baştan kullanılır.
- Çeviri akışı: dosya tabanlı (JSON/ICU) + topluluk çeviri aracı (Doküman 15). Eksik anahtar → İngilizce yedek.
- Metinler kod içinde sabitlenmez; lint kuralı ile denetlenir.

## 7. İçerik ve ton

Kısa, net, samimi ama profesyonel. Hata mesajı: ne oldu + ne yapılabilir. Gizlilik/izin metinleri sade dilde, "neden istiyoruz" ile birlikte.

## 8. Ayarlar paneli yerleşimi

Sağ alt ⚙ → sağdan açılan çekmece (≥ 900 px) / tam ekran (küçük). Sol sekmeler: Genel, Görünüm, Arama, Widget'lar, Oturumlar, Veri & Sync, Kısayollar, Gizlilik, Gelişmiş, Hakkında. Tüm değişiklikler **anında uygulanır ve kaydedilir** (Kaydet düğmesi yok); "Varsayılana sıfırla" bölüm bazında.

## 9. Kenar durumları (UX)

- İlk açılış, hiç veri yok → onboarding.
- Çok uzun grup/başlık → kırpma + tooltip.
- Ağ yok → ağa bağımlı widget'lar "çevrimdışı" rozetiyle.
- Depolama kota/bozulma → bilgilendirici banner + yedekten kurtarma önerisi.
- Eklenti güncellendi → "Yenilikler" kısa kart (kapatılabilir, tekrar gösterilmez).
- Gizli pencere → eklenti newtab override edilmez (tarayıcı varsayılanı); bu nedenle özel UX yok, yalnızca SSS notu.

## 10. Güncelleme: ızgara ve düzenleme akışı
Kartlar S/M/L (1/2/3 sütun) boyutundadır ve sürükle-bırakla yönetilir; global düzenleme modu yoktur. Kontroller hover'da belirir, silmeler geri alınabilir (Doküman 06 §13). Sağ alt ☰ menüsü: Grup ekle, Widget ekle, Sayfa ekle, Sayfayı yeniden adlandır, Sayfayı sil.

## 11. Güncelleme: parsel ızgarası
Kartlar sabit hücrelere (≈86×24 px, 16 px aralık) oturur; sürüklerken nokta ızgarası ve iniş hayaleti görünür; kimse itilmez, kilitli kart oynamaz. Ayrıntı Doküman 06 §23.

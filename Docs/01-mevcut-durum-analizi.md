# 01 — Mevcut Durum Analizi

Kaynak: proje dizinindeki ekran görüntüsü (`Ekran Resmi 2026-12-03 18.56.06.png`, Brave tarayıcısı, "Yeni Sekme").

## 1. Görselden çıkarılan mevcut özellikler

| Alan | Gözlem |
|------|--------|
| Tarayıcı | Brave (Chromium) — eklenti Chrome uyumlu |
| Sayfa sistemi | Üstte **"Anasayfa"** sekmesi ve **"+"** butonu → çoklu sayfa/çalışma alanı |
| Arama | Ortada yarı saydam arama kutusu ("Ara…"), sağında Google ikonu → arama motoru seçimi mevcut |
| Gruplar | 5 sütunlu **masonry** düzen: Sosyal Medya, Forumlar, Geliştirici, Yapay Zeka, Genel Konular, Alışveriş, İş ile Alakalı |
| Linkler | Favicon + başlık; grup başına ~4–10 link |
| Görsel stil | **Cam efekti (glassmorphism)** kartlar, geniş boşluklu tipografi, tam ekran duvar kağıdı (mürekkep/doğu resmi) |
| Kontroller | Sağ altta **menü (☰)** ve **ayarlar (⚙)** yüzen butonları |
| Adres çubuğu | Tarayıcı odaklı; eklenti odağı adres çubuğundan almıyor (Chrome davranışı) |
| Dil | Türkçe arayüz |
| Veri | Kullanıcıya özel gruplar (App Store Connect, Firebase, RevenueCat, Hetzner vb.) → ağırlıklı geliştirici kullanımı |

## 2. Güçlü yanlar (korunacak)

- Temiz, sakin, yüksek okunabilirlik.
- Kategori kartı yaklaşımı hızlı erişim için ideal.
- Çoklu sayfa fikri (iş/kişisel ayrımı) doğru temel.
- Duvar kağıdı ile kart kontrastı çözülmüş (blur + yarı saydam zemin).

## 3. Görselden tespit edilen boşluklar / fırsatlar

| # | Boşluk | Etki |
|---|--------|------|
| 1 | Sayfa başına yalnızca link grupları var; widget (saat, hava, not, yapılacaklar) görünmüyor | Günlük kullanım sınırlı |
| 2 | Kart yerleşimi masonry, **sürükle-bırak serbest yerleşim** doğrulanamıyor | Kişiselleştirme sınırlı |
| 3 | Arama kutusunda öneri / bookmark / geçmiş / hızlı komut yok | Hız kazancı kaçıyor |
| 4 | Sekme oturumları (kaydet/geri yükle) yok | Toby/Workona kullanım alanı |
| 5 | İçe/dışa aktarma, yedekleme, cihazlar arası senkron görünmüyor | Veri kaybı riski |
| 6 | Tema/duvar kağıdı seçenekleri bilinmiyor (tek görsel) | Kişiselleştirme |
| 7 | Dil: tek dil görünüyor; i18n yok olabilir | Küresel erişim |
| 8 | Link sağlığı, etiket, arama içi filtre, klavye kısayolu belirsiz | Büyüyen link setinde yönetim zorluğu |
| 9 | Erişilebilirlik (kontrast, odak halkası) doğrulanamıyor | Cam arka planda kontrast riski |
| 10 | Açık kaynak altyapısı (lisans, CI, katkı rehberi) yok | Bu dokümanların konusu |

## 4. Doğrulanması gereken (kod tabanı olmadığı için bilinmeyenler)

- Teknoloji yığını, derleme sistemi, Manifest sürümü.
- Verinin nerede saklandığı (storage.sync / local / IndexedDB).
- Mevcut izinler (tabs, bookmarks, topSites, favicon…).
- Mevcut gelir modeli (kullanıcı notu: "ücretli") ve lisans durumu.

→ Bu maddeler Doküman 16'da **bekleyen karar** olarak listelenir.

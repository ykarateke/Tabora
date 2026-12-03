# 12 — Test, Kalite ve Performans

## 1. Test piramidi

| Katman | Araç | Kapsam | Hedef |
|--------|------|--------|-------|
| Birim | Vitest | `core-*` saf mantık: sıralama, birleştirme, migrasyon, URL normalizasyonu, bang ayrıştırma, arama, kripto yardımcıları, import/export | ≥ %80 çekirdek |
| Bileşen | Vitest + Testing Library | UI bileşenleri, durum, erişilebilirlik özellikleri | Kritik bileşenler |
| Sözleşme | JSON Schema testleri | Export formatı, tema, widget manifest — örnek dosyalar ve bozuk dosyalar | Tümü |
| Entegrasyon | Vitest + `fake-indexeddb`, platform mock | Depo + op-log + sync adaptör sahtesi | Ana akışlar |
| E2E | Playwright (eklenti yüklü Chromium; Firefox ayrı iş) | Newtab açılışı, link ekle/sürükle, palet, içe/dışa aktarma, yeniden başlatma sonrası kalıcılık | Kritik yolculuklar |
| Erişilebilirlik | axe-core + manuel klavye/ekran okuyucu | Her ana ekran | 0 ciddi ihlal |
| Performans | Ölçüm betikleri + Lighthouse/Trace | Açılış süresi, paket boyutu, 10.000 link senaryosu | Bütçe içinde |
| Görsel regresyon | Playwright ekran görüntüsü | Tema/duvar kağıdı/cam kombinasyonları | Kritik görünümler |
| Güvenlik | Statik analiz + fuzz (import ayrıştırıcıları) | XSS/prototip kirliliği/zararlı dosya | Sıfır kritik |

## 2. Kritik E2E senaryoları

1. Kurulum → onboarding → şablonla grup oluştur → yenile → veriler duruyor.
2. Link ekle (yapıştır) → sürükle başka gruba → klavyeyle taşı → geri al.
3. Palet: link ara, Türkçe karakterli ara, bang kullan, izin reddi.
4. Dışa aktar → verileri sil → içe aktar → özdeşlik.
5. Migrasyon: eski şema örneği yükle → otomatik yükselt → yedek oluşmuş.
6. Çoklu sekme: iki newtab'da değişiklik → diğerine yansıma.
7. Çevrimdışı: ağ kapalı → ağlı widget "çevrimdışı" → çekirdek bozulmaz.
8. İzin akışı: `tabs` optional izni ver/reddet → oturum özelliği davranışı.
9. Brave/Firefox smoke: açılış + temel akış.
10. Sync (P2): iki sanal cihaz, eşzamanlı düzenleme → çakışma çözümü.

## 3. Test verisi

- Üretici (generator) ile 100 / 1.000 / 10.000 link veri setleri, Türkçe/emoji/uzun başlık/IDN URL.
- Altın dosya (golden) seti: her formatVersion için export örnekleri; geriye uyumluluk testi.
- Bozuk dosya külliyatı: kesik JSON, yanlış tip, dev dosya, `__proto__`, zararlı şema.

## 4. CI/CD (GitHub Actions)

| İş | İçerik | Zorunlu mu |
|----|--------|:----------:|
| lint+tip | ESLint, `tsc --noEmit`, bağımlılık sınırları | ✔ |
| birim+bileşen | Vitest + kapsam eşiği | ✔ |
| build | Tüm hedefler (chrome, edge, firefox) | ✔ |
| boyut bütçesi | Çekirdek JS ≤ 150 KB gzip, newtab toplam bütçesi | ✔ |
| e2e | Playwright (Chromium), nightly Firefox | ✔ / nightly |
| a11y | axe | ✔ |
| güvenlik | CodeQL, secret scan, `audit`, lisans taraması | ✔ |
| sürüm | Changesets → etiket → artefakt → mağaza yükleme (elle onaylı) | Etiketle |

PR birleştirme koşulu: tüm zorunlu işler yeşil + en az 1 inceleme.

## 5. Performans ölçüm planı

- **Senaryolar:** soğuk açılış (tarayıcı yeni açıldı), sıcak açılış, 1.000/10.000 link, büyük duvar kağıdı, widget'lı sayfa.
- **Metrikler:** ilk boyama, etkileşime hazır, JS çalıştırma süresi, bellek (heap), depo okuma süresi, palet gecikmesi.
- **Araçlar:** `performance.mark/measure` kodda; Chrome DevTools Performance izleri; Lighthouse (extension sayfası); CI'da otomatik benchmark ve eşik karşılaştırma (±%10 regresyon uyarısı).
- **Bütçe aşımı** = birleştirmeyi engeller (boyut) veya uyarı (süre, gürültü nedeniyle).
- Düşük donanım profili (4× CPU kısıtlama) ile ek kontrol.

## 6. Manuel QA kontrol listesi (her sürüm)

- Temiz kurulum ve güncelleme (önceki sürümden veri korunuyor).
- Chrome, Brave, Edge, Firefox üzerinde açılış + temel akış.
- Açık/koyu tema, 3 farklı duvar kağıdı, yüksek kontrast, %150 yazı.
- Klavye-only tam tur, ekran okuyucu (VoiceOver) kısa tur.
- İzin isteme/reddetme akışları.
- Çevrimdışı, yavaş disk, depolama dolu davranışı.
- Dışa/içe aktarma, otomatik yedek geri yükleme.
- TR/EN metin taşması ve çeviri eksiği.

## 7. Kalite kapıları (Definition of Done)

Özellik "bitti" sayılır: (1) spesifikasyon güncel, (2) birim/E2E testleri, (3) a11y kontrolü, (4) i18n anahtarları (en az TR+EN), (5) performans bütçesi içinde, (6) izin değişikliği varsa `PERMISSIONS.md` güncel, (7) CHANGELOG girdisi, (8) güvenlik değerlendirme notu (yeni girdi/ağ varsa).

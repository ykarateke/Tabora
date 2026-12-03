# 14 — Yol Haritası

Süreler kabaca **tek-iki kişilik ekip** varsayımıdır (haftalık, tahmini). Kapsam sabit, tarih esnektir.

## Faz 0 — Temel (2–3 hf)
- Repo kurulumu: monorepo, WXT, TS, lint/format, CI iskeleti, lisans, CONTRIBUTING, CoC, SECURITY.
- Tasarım belirteçleri + cam efekti prototipi.
- **Mevcut Tabora'nın kod/veri incelemesi** ve legacy importer kararı (K-03).
- ADR'ler: çatı, UI kütüphanesi, depolama, lisans (Doküman 16).
- Performans ölçüm iskeleti (boş newtab bütçesi).
**Çıkış ölçütü:** boş newtab 50 ms altında açılır; CI yeşil; lisans kararı verilmiş.

## Faz 1 — MVP / v0.1 (4–6 hf)
Kapsam: F-01–04, F-06, F-20, F-26, F-60 (galeri+yükleme), F-62, F-66, F-70, F-80, F-82 (TR/EN), F-84.
- Veri katmanı (IndexedDB, migrasyon altyapısı, op-log iskeleti).
- Sayfa/grup/link CRUD + sürükle-bırak (klavye dahil).
- Arama kutusu + motor seçimi.
- Tema/duvar kağıdı, açık/koyu.
- JSON dışa aktarma.
- Mevcut kullanıcı verisini içe aktarma (legacy importer).
**Çıkış ölçütü:** Mevcut Tabora ile **özellik eşitliği**; iç dağıtım (beta).

## Faz 2 — v0.5 / "kapsamlı" yükseliş (6–8 hf)
Kapsam: F-05, F-07, F-08, F-10, F-21, F-22, F-30–F-33, F-36, F-42, F-61, F-64, F-67, F-91.
- Komut paleti + bang.
- Widget kayıt sistemi + saat, todo, notlar, pomodoro.
- Popup/sağ tık "Tabora'ya ekle".
- Etiket/çoklu seçim/çöp kutusu.
- Otomatik kontrast, sayfa bazlı tema.
**Çıkış ölçütü:** herkese açık beta (Chrome + Edge); a11y denetimi.

## Faz 3 — v1.0 (6–8 hf)
Kapsam: F-50, F-51, F-71, F-72, F-73, F-81, F-83 + Firefox desteği + stabilizasyon.
- Sekme oturumları (optional `tabs`).
- İçe aktarma (yer imi HTML, Raindrop, Toby, Tabliss/Bonjourr).
- Otomatik yerel yedek, tarayıcı sync (ayarlar).
- Onboarding ve şablonlar.
- Firefox derlemesi + test matrisi.
- Dokümantasyon sitesi, gizlilik, Limited Use beyanı, mağaza kayıtları.
**Çıkış ölçütü:** v1.0 mağaza yayını (açık kaynak duyurusu), güvenlik gözden geçirmesi, performans bütçesi tamam.

## Faz 4 — v1.x "Sync ve ekosistem" (8–12 hf)
Kapsam: F-74, F-75, F-76, F-77, F-34, F-35, F-38, F-40, F-52–F-55, F-63, F-65, F-86, F-87.
- Dosya/WebDAV sync, ardından **Tabora Cloud** (E2EE) + ödeme akışı.
- Hava, takvim (ICS), RSS widget'ları.
- Tema paketleri, özel CSS.
- Yan panel (oturumlar).
- Kripto/sync tasarımı dış incelemesi.

## Faz 5 — Keşif (belirsiz)
F-43/F-94 (widget SDK + galeri), F-90 (AI, kendi anahtarınla), F-92/F-93 (paylaşım/ekip), Safari, F-85 (gizli sayfa), F-09, F-39, F-41.

## Kilometre taşları

| MT | Tanım | Faz |
|----|-------|-----|
| M0 | Repo + CI + lisans kararı | 0 |
| M1 | Özellik eşitliği (iç beta) | 1 |
| M2 | Herkese açık beta | 2 |
| M3 | v1.0 + açık kaynak duyurusu | 3 |
| M4 | Cloud (E2EE sync) ilk sürüm | 4 |
| M5 | Widget SDK / topluluk galerisi | 5 |

## Bağımlılıklar ve kritik yol

1. Veri modeli + migrasyon → her şeyin temeli.
2. Platform adaptörü → Firefox ve test edilebilirlik.
3. Op-log (Faz 1'de iskelet) → geri alma + sync; **sonradan eklemek pahalı**, baştan tasarlanır.
4. Lisans/gelir kararı → Cloud yatırımından önce.

## Kapsam yönetimi

- Yeni fikir: `Fikir` issue'su → değerlendirme (kullanıcı değeri / maliyet / gizlilik etkisi / izin etkisi) → P-sınıfı.
- Değişmez kısıtlar: performans bütçesi, minimum izin, varsayılan gizlilik. Bunları bozan özellik **kabul edilmez** veya opsiyonel/ayrı pakete alınır.

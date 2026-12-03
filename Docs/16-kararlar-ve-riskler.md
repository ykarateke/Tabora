# 16 — Karar Kayıtları (ADR) ve Riskler

## 1. Karar kayıtları

Durum: ✅ önerildi/kabul, ⏳ **kullanıcı kararı bekliyor**.

| ID | Karar | Durum | Öneri / Not |
|----|-------|:-----:|-------------|
| K-01 | Gelir modeli | ✅ | **Karar: ilk aşamada her şey ücretsiz + açık kaynak, tüm özellikler dahil; gelir sonra değerlendirilecek.** Referans: Doküman 10 (B seçeneği) |
| K-02 | Eklenti lisansı (MIT vs AGPL) | ⏳ | Sunucu AGPL; eklenti MIT veya AGPL — hukuki görüşle |
| K-03 | Mevcut Tabora kod tabanı/yığını, devam mı yeniden yazım mı | ⏳ | Kod yok; ekran görüntüsünden karar verilemez. Yeniden yazım önerisi: WXT+TS+Preact; legacy importer ile veri geçişi |
| K-04 | DCO mu CLA mı | ⏳ | Varsayılan DCO |
| K-05 | Çok tarayıcı kapsamı v1.0'da Firefox dahil mi | ✅ | Evet; Safari Faz 5 |
| K-06 | Birincil depo IndexedDB | ✅ | `storage.sync` yalnızca küçük ayarlar |
| K-07 | Content script yok | ✅ | İzin/gizlilik minimizasyonu |
| K-08 | Varsayılan sıfır telemetri | ✅ | Opt-in anonim hata raporu P2 |
| K-09 | Favicon: yerel `_favicon` + harf avatarı; 3. taraf servis yok | ✅ | Firefox'ta sınırlı |
| K-10 | Uzaktan kod yok; widget SDK yerel/sandbox | ✅ | MV3 uyumu |
| K-11 | Op-log + HLC + LWW sync tasarımı Faz 1'de iskelet | ✅ | Sonradan eklemek pahalı |
| K-12 | Argon2id (WASM) vs PBKDF2 | ⏳ | Argon2id tercih; WASM CSP etkisi test edilecek |
| K-13 | Marka adı/logo ve alan adı (Tabora) uygunluğu | ⏳ | Marka/alan adı taraması gerekli |
| K-14 | Cloud altyapı tercihi (kendi sunucu/Hetzner vs yönetilen) | ⏳ | Gizlilik + maliyet; self-host seçeneği korunur |
| K-15 | Mevcut ücretli kullanıcılar için geçiş politikası | ⏳ | Her şey ücretsiz olduğundan ödeme geçişi gerekmez; yalnızca duyuru/iletişim (ve ödeyenler için isteğe bağlı teşekkür rozeti) |
| K-16 | UI çalışma zamanı: Preact vs Svelte | ⏳ | Prototip ölçümüyle (paket + DX) |
| K-17 | `favicon` iznini zorunlu mu optional mu | ⏳ | Uyarı davranışını mağazada doğrula |

## 2. Risk kaydı

Olasılık (O) / Etki (E): D=düşük, O=orta, Y=yüksek.

| # | Risk | O | E | Önlem |
|---|------|:-:|:-:|-------|
| R-01 | Yeni sekme yavaşlığı (özellik şişmesi) | O | Y | Performans bütçesi CI kapısı, lazy yükleme, snapshot |
| R-02 | Veri kaybı (migrasyon/sync hatası) | O | Y | Otomatik yedek, atomik işlem, golden testler, çöp kutusu |
| R-03 | Mağaza reddi/kaldırma (izin, politika) | O | Y | Optional izin, açık beyan, 2026 politika uyumu, canlı politika kontrolü |
| R-04 | Gelir düşüşü (ücretliden açık kaynağa) | Y | O | Cloud modeli, bağış, geçiş politikası, şeffaf iletişim |
| R-05 | Ticari kapalı fork | O | O | Marka politikası, Cloud farkı, lisans seçimi |
| R-06 | Chromium değişiklikleri (API/politika) | O | O | Platform adaptörü, takip, sürüm matrisi |
| R-07 | Firefox/Safari davranış farkları | Y | D-O | Yetenek tespiti, zarif düşüş, ayrı smoke testleri |
| R-08 | Tedarik zinciri saldırısı | D | Y | Az bağımlılık, kilit, tarama, imzalı yayın, 2FA |
| R-09 | Sync kripto hatası | D | Y | Standart primitifler, dış inceleme, Faz 4'e erteleme |
| R-10 | Bakımcı tükenmişliği / terk edilme | O | Y | Kapsam disiplini, ≥ 2 maintainer, otomasyon |
| R-11 | Telif (duvar kağıdı/ikon/font) | O | O | `ASSETS.md`, yalnızca CC0/CC BY/kendi üretim, atıflar |
| R-12 | Erişilebilirlik gerilemesi (cam arka plan) | O | O | Otomatik kontrast, axe CI, manuel testler |
| R-13 | Newtab çakışması (diğer eklentiler) | Y | D | SSS + tanılama ekranı |
| R-14 | Marka/alan adı çakışması | O | O | K-13 taraması |
| R-15 | Mevcut kod tabanıyla uyumsuzluk (bu dokümanlar sıfırdan varsayar) | Y | O | Faz 0'da kod incelemesi, dokümanların uyarlanması |

## 3. Açık sorular (kullanıcıya)

1. Mevcut Tabora'nın kaynak kodu hangi yığında, yayında mı, kaç kullanıcı var?
2. "Ücretli" ifadesi mevcut Tabora'nın modeli mi; gelecekte de gelir bekleniyor mu (K-01)?
3. Firefox v1.0 hedefi gerçekten istenen mi yoksa yalnızca Chromium mu?
4. Marka: "Tabora" adı kesin mi, alan adı ve sosyal hesaplar alındı mı?
5. Ekip büyüklüğü/zaman çizelgesi (Faz süreleri buna göre ayarlanır)?
6. Türkçe öncelikli mi, global mi (mağaza metinleri, topluluk dili)?

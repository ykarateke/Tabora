# 10 — Lisans ve Gelir Modeli

> **KARAR (2026-12-03): İlk aşamada her şey ücretsiz ve açık kaynak, tüm özellikler dahil. Gelir modeli sonraya ertelendi.** Aşağıdaki seçenekler ve öneri, ileride değerlendirmek için referanstır; şu an uygulanmaz. Ödeme/lisans kodu yazılmaz, Cloud (F-75) ve ekip özellikleri (F-93) ücretlilik kararı verilene kadar "ücretsiz/opsiyonel" varsayılır.
>
> Eski not: Mevcut Tabora ücretli; açık kaynağa geçişte gelir kaybı nasıl yönetilecek sorusu burada ele alınır (bkz. Doküman 16, K-01/K-02).

## 1. Gerçekler (araştırma)

- Chrome Web Store'un yerleşik ödeme sistemi **kaldırıldı** (2020 duyurusu); geliştiriciler üçüncü taraf ödeme sağlayıcısına geçmek zorunda. Üçüncü taraf ödeme **izinli**, ancak para kazanma/paywall mağaza kaydında **açıklanmalı**.
- **ExtensionPay**: açık kaynak istemci (ExtPay.js), arka uç gerektirmeden Stripe üzerinden abonelik/tek seferlik; ücret ≈ Stripe %2.9 + 0.30 $ (+ servis payı — güncel fiyat **doğrulanmalı**). Yalnızca Stripe kısıtı var.
- Açık çekirdek (open core) modelinde ücretli özellikler genelde **sunucu gerektiren** işler (sync, ekip, barındırma); yalnızca istemci tarafında çalışan kilitli özellikler **fork ile kolayca açılır**, lisanstan bağımsız.
- Çok serbest (ücretsiz) katman → dönüşüm düşer; çok kısıtlı katman → topluluk/itibar kaybı (Momentum örneği).

## 2. Seçenekler

| Seçenek | Açıklama | Artı | Eksi |
|---------|----------|------|------|
| **A. Tamamen ücretsiz + bağış** | GitHub Sponsors, Open Collective, Ko-fi | En saf OSS, güven | Gelir belirsiz |
| **B. Açık çekirdek + ücretli Cloud (öneri)** | Eklenti (tüm yerel özellikler) MIT/AGPL; ücretli: Tabora Cloud (E2EE sync, cihazlar arası, ekip/paylaşım, ek depolama) | Gelir gerçek maliyetle (sunucu) hizalı; etik; fork riski düşük (sunucu hizmeti) | Cloud altyapısı bakım yükü |
| **C. Ücretli "Pro" kilitli özellikler (istemci)** | Lisans anahtarıyla widget/tema/oturum kilidi | Basit | Fork ile aşılır; OSS ruhuna ters; topluluk tepkisi |
| **D. Kaynak-erişilebilir (FSL/BSL)** | Rakip ticari kullanıma kısıt, 2 yıl sonra OSS | Ticari koruma | OSI "açık kaynak" değil; topluluk katkısı azalır |
| **E. Hizmetler** | Kurumsal destek, özel tema/entegrasyon, eğitim | Katkıyla çelişmez | Ölçeklenmez |

## 3. Öneri

**B + A + (isteğe bağlı) E:**
1. Eklentinin **tüm yerel işlevi** ücretsiz ve açık kaynak: sayfalar, gruplar, komut paleti, widget'lar, oturumlar, tema, import/export, dosya/WebDAV sync.
2. **Tabora Cloud** (opsiyonel, ücretli, E2EE): otomatik cihazlar arası sync, sürüm geçmişi, paylaşılabilir/ekip sayfaları, büyük depolama, gelişmiş yedek. Self-host edilebilir sunucu kodu da açık (kendi altyapısını kuran ücretsiz kullanır).
3. Bağış kanalları (Sponsors/Open Collective).
4. Mevcut ücretli kullanıcılar için **geçiş politikası**: ömür boyu/yıllık ödeyenlere Cloud kredisi veya "Kurucu Destekçi" rozeti (karar bekliyor).

> Neden: ücretli kısım gerçekten **sunucu maliyeti** olan şeye bağlı; istemci kodu tamamen açık olduğu için fork'un ticari değeri sınırlı, topluluk güveni yüksek.

## 4. Lisans seçimi

| Bileşen | Önerilen lisans | Gerekçe |
|---------|----------------|---------|
| Eklenti (client) | **MIT** *veya* **AGPL-3.0** | MIT: maksimum benimseme; AGPL: kapalı ticari fork'a karşı koruma — **ancak AGPL'nin ağ-kullanım maddesi istemci eklentide zayıf etkilidir** (bu çıkarım proje içi değerlendirmedir, hukuki danışmanlık değildir) |
| Cloud sunucusu | **AGPL-3.0** | Barındırılan kopya kullanıcıya kaynak açma yükümü getirir |
| Dokümantasyon | CC BY 4.0 | |
| Görsel/duvar kağıdı varlıkları | Her biri kendi lisansı (CC0/CC BY), `ASSETS.md` | Telif temizliği |
| Marka ("Tabora" adı/logo) | **Marka politikası** (kod lisansından ayrı) | Fork'un resmi görünmesini önler |

Ön tavsiye: **Eklenti = MIT? / Sunucu = AGPL**. Ticari fork riski ciddiye alınıyorsa eklenti için de AGPL değerlendirilir; hukuki görüş alınmalı.

Ek gereksinimler: `LICENSE`, `NOTICE`, bağımlılık lisans taraması (uyumsuz GPL/kapalı bağımlılık engelleme), **DCO** (Signed-off-by) veya CLA (karar bekliyor — CLA yoksa gelecekte çift lisans zorlaşır).

## 5. Ödeme ve lisans teknik notları (yalnızca Cloud)

- Ödeme: Stripe (Checkout + müşteri portalı) veya Merchant of Record (Paddle/Lemon Squeezy/Polar) — **vergi/KDV yükü** MoR'da sağlayıcıda. Türkiye'den satış için vergi/fatura konusu muhasebeciyle netleştirilir.
- Eklenti ↔ Cloud: oturum belirteci + abonelik durumu; **eklenti yerel özellikleri abonelik kontrolü yapmaz**.
- Mağaza uyumu: ücretli Cloud eklenti açıklamasında belirtilir; eklenti içi ödeme akışı yeni sekmede dış siteye yönlendirir (kimlik bilgisi eklentide toplanmaz).
- Chrome Web Store eski Licensing API'sine bağımlılık **yok** (kullanılmayacak).

## 6. Fiyatlandırma taslağı (varsayım, doğrulanacak)

| Katman | Fiyat | İçerik |
|--------|------|--------|
| Free | 0 | Tüm yerel özellikler, dosya/WebDAV sync |
| Cloud | ~2–4 $/ay veya ~20–30 $/yıl | E2EE sync, sürüm geçmişi, 5 GB, 5 cihaz |
| Team (P3) | kişi başı | Paylaşılan sayfalar, roller |

Rakip referans: Momentum Plus yaklaşık 30 $/yıl (kaynaklara göre; doğrulanmalı).

## 7. Sürdürülebilirlik

- Cloud maliyet kalemleri: barındırma, yedek, e-posta, ödeme komisyonu, destek zamanı.
- Başabaş analizi pilot veriyle yapılır; kâr hedefi değil **sürdürülebilirlik** hedefi.
- Şeffaflık: aylık gelir/gider notu (isteğe bağlı), Open Collective ile açık muhasebe.

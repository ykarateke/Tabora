# 00 — Vizyon ve Kapsam

## 1. Vizyon

Yeni sekme, kullanıcının günde onlarca kez gördüğü tek sayfadır. Tabora bu sayfayı **hızlı, güzel, kişiselleştirilebilir ve gizliliğe saygılı** bir başlangıç merkezi yapar: tek tıkla her yere ulaş, günlük akışını gör, dağınık sekmeleri topla.

> Tek cümle: *"Tarayıcının boş sayfasını, sana ait hızlı ve gizli bir kontrol paneline çevir."*

## 2. Hedef kitle

| Persona | İhtiyaç |
|---------|---------|
| Geliştirici / maker (ana persona) | Çok sayıda panel/servis linki, GitHub/Figma/Store konsolları, kategorili hızlı erişim |
| Bilgi çalışanı | Sayfa/çalışma alanı ayrımı (iş, kişisel), notlar, yapılacaklar, takvim |
| Gizlilik odaklı kullanıcı | Hesapsız, telemetri-siz, yerel veri, açık kaynak denetlenebilirlik |
| Çok cihaz kullanıcısı | Cihazlar arası senkron, yedek/geri yükle |

## 3. Hedefler

1. Yeni sekme **< 100 ms** içinde etkileşime hazır (bkz. Doküman 04 performans bütçesi).
2. Ekran görüntüsündeki mevcut deneyimi (sayfalar, kategori kartları, arama, duvar kağıdı) **eksiksiz koru**, üzerine kapsamlı özellik katmanı ekle.
3. **Offline-first, hesapsız çalışma**; hesap yalnızca isteğe bağlı sync için.
4. Chrome, Brave, Edge, Firefox (ve sonra Safari) tek kod tabanından.
5. Açık kaynak, katkıya uygun, belgelenmiş, test edilmiş.
6. Sürdürülebilir bir gelir yolu (bkz. Doküman 10) — çekirdek özellikler hiçbir zaman paywall arkasına alınmaz (öneri, karar bekliyor).

## 4. Hedef dışı (şimdilik)

- Tarayıcı kabuğu/fork'u (Tabora yalnızca eklentidir).
- Kullanıcı verisinden reklam/analitik geliri.
- Mobil tarayıcı (Chrome Android eklenti desteklemez; Firefox Android ayrı faz kararı).
- Tam teşekküllü not alma / proje yönetimi uygulaması (hafif widget'lar var, rakip ürün değil).
- AI özellikleri **zorunlu** değil; yalnızca isteğe bağlı, kullanıcının kendi anahtarıyla (Faz 4).

## 5. Başarı ölçütleri

| Ölçüt | Hedef |
|-------|-------|
| Yeni sekme ilk boyama (LCP) | < 150 ms soğuk, < 80 ms sıcak |
| Mağaza puanı | ≥ 4.6 |
| Çökme/hata raporu (opt-in) | < %0.1 oturum |
| Aktif katılımcı (açık kaynak) | 6. ayda ≥ 10 dış katkıcı |
| Yedek/geri yükleme bütünlüğü | %100 round-trip testi |

> Ölçüm yalnızca kullanıcı **açıkça** izin verirse veya mağaza istatistikleri/GitHub üzerinden yapılır; uzaktan telemetri varsayılan kapalıdır.

## 6. Tasarım ilkeleri

1. **Hız her şeyden önce.** Yeni sekme yavaşsa ürün başarısızdır.
2. **Yerel öncelik.** Veri cihazdadır; bulut opsiyoneldir.
3. **Minimum izin.** Her izin gerekçelendirilir, mümkünse *optional permission*.
4. **Güzel varsayılanlar.** Sıfır ayarla şık görünür; ayar derinliği isteyene açılır.
5. **Klavye-öncelikli, erişilebilir.**
6. **Genişletilebilir.** Widget ve tema sistemi sonradan eklentiye açılabilir.

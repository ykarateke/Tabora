# 02 — Pazar ve Rakip Araştırması

> Yöntem: web araması (Aralık 2026). Kaynakların çoğu blog/SEO niteliğindedir ve tarafgir olabilir; **fiyat ve puanlar yayın öncesi mağazalardan doğrulanmalıdır**. Bağlantılar Doküman 17'dedir.

## 1. Rakip özeti

| Ürün | Odak | Model | Güçlü | Zayıf |
|------|------|-------|-------|-------|
| **Momentum** | Odak paneli: saat, hedef, todo, alıntı | Freemium; ücretli sürümde pomodoro, çoklu todo, özel arka plan, sesler, geri sayım (kaynağa göre ~30 $/yıl) | Şık, bilinen marka | Hesap bağlı; tabs/history/bookmarks izinleri; özellikler paywall'da |
| **Tabliss** | Çok widget'lı, özelleştirilebilir | **Açık kaynak**, ücretsiz | Gizlilik, hesapsız, çok widget | Cilası daha az, link-odaklı değil |
| **Bonjourr** | Minimalist başlangıç sayfası | Açık kaynak, ücretsiz | Hız, sadelik, yüksek puan (Chrome ~4.9) | Derin özellik azlığı |
| **Infinity New Tab** | Hız-arama (speed dial) + widget | Freemium, hesap bağlı | Zengin içerik | Ağır JS paketi, daha yavaş |
| **Toby** | Sekme/koleksiyon yönetimi | Freemium (ekip özellikleri) | Oturum ve koleksiyon | Dashboard değil |
| **Workona / Raindrop / start.me** | Çalışma alanı, yer imi, web tabanlı başlangıç | Freemium/ücretli | Sync, paylaşım, ekip | Bulut zorunlu, ücretli |
| **Speed Dial 2 / Fenix / Humble** | Hızlı arama, link ızgarası | Karışık | Basitlik | Sınırlı widget |

## 2. Rakiplerden çıkan fırsat matrisi

| Yetenek | Momentum | Tabliss | Bonjourr | Toby | **Tabora hedefi** |
|---------|:-------:|:-------:|:--------:|:----:|:------------------:|
| Link grupları / kartlar | – | ◐ | ◐ | ✔ | **✔✔** (mevcut güç) |
| Çoklu sayfa/çalışma alanı | – | – | – | ✔ | **✔** |
| Widget'lar | ✔ | ✔✔ | ◐ | – | **✔** |
| Sekme oturumları | – | – | – | ✔✔ | **✔** |
| Komut paleti / hızlı arama | – | – | ◐ | – | **✔✔** |
| Hesapsız / yerel | – | ✔ | ✔ | – | **✔** |
| Açık kaynak | – | ✔ | ✔ | – | **✔** |
| Uçtan uca şifreli sync | – | – | ◐ | – | **✔ (opsiyonel)** |
| Tema/duvar kağıdı sistemi | ✔ | ✔ | ✔ | – | **✔** |
| Gelişmiş link yönetimi (etiket, sağlık, import) | – | – | – | ◐ | **✔✔** |

(✔✔ güçlü, ✔ var, ◐ kısmi, – yok)

## 3. Konumlandırma

Tabora = **Tabliss'in gizliliği + Bonjourr'un hızı + Toby'nin sekme yönetimi + Raindrop'un link organizasyonu**, tek bir hesapsız, açık kaynak, link-merkezli yeni sekme eklentisinde.

Farklılaştırıcılar:
1. **Link-merkezli** tasarım: grup/kart/sayfa birinci sınıf; widget ikincil.
2. **Komut paleti** (`/` veya `Ctrl/Cmd+K`): linkler, yer imleri, geçmiş, sekmeler, ayarlar tek aramada.
3. **Sekme oturumları** ile "yeni sekme = çalışma alanı".
4. **Yerel öncelik + opsiyonel E2EE sync**.
5. **Geliştirici dostu**: JSON ile dışa/içe aktarım, kısayol, "Git repo / panel link şablonları".

## 4. Pazardan çıkan dersler

- Paywall'lı temel özellikler (özel arka plan, çoklu todo) kullanıcıyı açık kaynak alternatiflere itiyor → **temel özellikler ücretsiz kalmalı**.
- Ağır paket = yavaş yeni sekme = olumsuz yorum → performans bütçesi şart.
- Geniş izin isteyen eklentiler güven kaybeder → **opsiyonel izinler**.
- Mağaza politikaları 2026'da veri toplama konusunda sıkılaştı (bkz. Doküman 09).

# Tabora — Teknik Doküman Seti

> Durum: **Planlama (kod yok)** · Sürüm: 0.1 taslak · Tarih: 2026-12-03

Tabora, tarayıcının "Yeni Sekme" sayfasını kişisel bir **başlangıç merkezine** (start page / launcher / dashboard) çeviren, açık kaynak bir tarayıcı eklentisidir. Bu klasör, kod yazılmadan önce ürünün tamamının nasıl yapılacağını tanımlar.

## Okuma sırası

| # | Doküman | Ne anlatır |
|---|---------|-----------|
| 00 | [Vizyon ve Kapsam](00-vizyon-ve-kapsam.md) | Neden, kim için, hedef / hedef-dışı |
| 01 | [Mevcut Durum Analizi](01-mevcut-durum-analizi.md) | Ekran görüntüsünden çıkarılan mevcut özellikler ve boşluklar |
| 02 | [Pazar ve Rakip Araştırması](02-pazar-ve-rakipler.md) | Momentum, Tabliss, Bonjourr, Infinity, Toby… |
| 03 | [Ürün Gereksinimleri (PRD)](03-urun-gereksinimleri.md) | Tam özellik listesi, öncelik, kabul kriterleri |
| 04 | [Mimari](04-mimari.md) | Katmanlar, bileşenler, veri akışı, performans bütçesi |
| 05 | [Veri Modeli](05-veri-modeli.md) | Varlıklar, alanlar, depolama stratejisi, migrasyon |
| 06 | [Özellik Spesifikasyonları](06-ozellik-spesifikasyonlari.md) | Her modülün davranışı ve kenar durumları |
| 07 | [UI/UX Spesifikasyonu](07-ui-ux-spesifikasyonu.md) | Layout, tema, etkileşim, erişilebilirlik, i18n |
| 08 | [Manifest, İzinler ve Tarayıcı Uyumu](08-manifest-izinler-uyum.md) | MV3, izinler, CSP, Brave/Firefox/Safari farkları |
| 09 | [Senkronizasyon, Güvenlik ve Gizlilik](09-sync-guvenlik-gizlilik.md) | Sync, yedek, şifreleme, tehdit modeli, mağaza politikası |
| 10 | [Lisans ve Gelir Modeli](10-lisans-ve-gelir-modeli.md) | Açık kaynak + sürdürülebilirlik seçenekleri |
| 11 | [Teknoloji Yığını ve Repo Yapısı](11-teknoloji-ve-repo-yapisi.md) | Araçlar, klasör yapısı, kod standartları |
| 12 | [Test, Kalite ve Performans](12-test-kalite-performans.md) | Test piramidi, CI, performans bütçesi |
| 13 | [Yayın ve Mağaza Süreci](13-yayin-ve-magaza.md) | Chrome/Edge/Firefox/Brave yayın adımları |
| 14 | [Yol Haritası](14-yol-haritasi.md) | Fazlar, kilometre taşları, MVP kesiti |
| 15 | [Açık Kaynak Yönetişimi](15-acik-kaynak-yonetisim.md) | Katkı, CoC, issue/PR süreci, güvenlik bildirimi |
| 16 | [Karar Kayıtları (ADR) ve Riskler](16-kararlar-ve-riskler.md) | Alınan/bekleyen kararlar, risk tablosu |
| 17 | [Kaynaklar](17-kaynaklar.md) | Araştırmada kullanılan bağlantılar |

## Önemli not

Mevcut Tabora'nın kaynak kodu proje dizininde yok; yalnızca bir ekran görüntüsü var. Bu yüzden mevcut teknoloji yığınına dair hiçbir şey **varsayılmadı**; [Doküman 11](11-teknoloji-ve-repo-yapisi.md) sıfırdan öneri sunar. Mevcut kod tabanı varsa Doküman 04/05/11 ona göre uyarlanmalıdır. Bekleyen kararlar [Doküman 16](16-kararlar-ve-riskler.md) içinde işaretlidir.

## Görseller

Ekran görüntüsü [`images/`](images/) klasöründedir (ana `README.md` kullanır): `newtab-dark.png`. Depoya yalnızca kişisel veri içermediği onaylanan görüntüler eklenir.

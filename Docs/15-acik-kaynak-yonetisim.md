# 15 — Açık Kaynak Yönetişimi

## 1. Depo dosyaları (açılışta hazır olacaklar)

| Dosya | İçerik |
|-------|--------|
| `README.md` | Ne, neden, ekran görüntüleri, kurulum, hızlı başlangıç, gizlilik özeti |
| `LICENSE`, `NOTICE` | Lisans ve 3. taraf bildirimleri (Doküman 10) |
| `CONTRIBUTING.md` | Geliştirme ortamı, branch/commit kuralları, test, PR süreci, DCO/CLA |
| `CODE_OF_CONDUCT.md` | Contributor Covenant tabanlı, TR+EN |
| `SECURITY.md` | Güvenlik açığı bildirme (özel kanal, 90 gün koordineli ifşa) |
| `PERMISSIONS.md` | Her iznin gerekçesi |
| `PRIVACY.md` | Gizlilik politikası (site ile eşit) |
| `ASSETS.md` | Görsel/duvar kağıdı lisans ve atıfları |
| `CHANGELOG.md` | Changesets ile otomatik |
| `GOVERNANCE.md` | Roller, karar alma |
| `.github/ISSUE_TEMPLATE/*` | Hata, özellik, çeviri, güvenlik (yönlendirme) |
| `.github/PULL_REQUEST_TEMPLATE.md` | Kontrol listesi (test, i18n, izin, bütçe, doküman) |

## 2. Roller

- **Maintainer:** birleştirme/sürüm yetkisi, yön belirleme. Başlangıçta kurucu ekip.
- **Reviewer:** düzenli katkıcı; alan sahibi (UI, sync, i18n, docs).
- **Contributor:** herkes.
- **Translator:** çeviri katkıcıları (kod yazmadan).
Karar alma: küçük kararlar PR içinde; mimari/lisans/izin kararları **ADR** + maintainer onayı (hedef: konsensüs, tıkanırsa kurucu karar verir; GOVERNANCE.md'de yazılı).

## 3. Katkı akışı

1. Issue aç veya "good first issue" seç → görev yorumla/üstlen.
2. Fork → branch → geliştir (test + doküman + i18n).
3. PR: şablonu doldur, CI yeşil, ekran görüntüsü/kayıt (UI için).
4. İnceleme: en az 1 maintainer/reviewer; 7 iş günü içinde ilk yanıt hedefi.
5. Birleştirme (squash), değişiklik günlüğü girdisi (Changeset).
Kural: **izin ekleyen, ağ isteği ekleyen, bağımlılık ekleyen** PR'lar ek incelemeden geçer.

## 4. Sağlık ve etiketler

`good first issue`, `help wanted`, `bug`, `feature`, `a11y`, `i18n`, `perf`, `security`, `privacy`, `breaking`, `needs-design`, `needs-repro`, `wontfix`. Stale bot yok veya yumuşak (kullanıcıyı küstürmeyen).

## 5. Çeviri süreci

- Kaynak dil: İngilizce (anahtarlar), ilk tam çeviri: Türkçe.
- Araç: Weblate/Crowdin (açık kaynak planı) **veya** dosya-PR tabanlı.
- Yeni dil kabul eşiği: ≥ %90 tamamlanma + bir bakımcı gönüllü.
- Çeviri bağlam notları ve ekran görüntüleri anahtarlara eklenir.

## 6. Topluluk ve iletişim

GitHub Discussions (soru, fikir), isteğe bağlı sohbet (Discord/Matrix), duyuru kanalı (sürüm notları), yol haritası **herkese açık** proje panosu (GitHub Projects).

## 7. DCO / CLA kararı

- **DCO** (Signed-off-by): hafif, katkıcı dostu — açık kaynak ruhuna uygun varsayılan öneri.
- **CLA**: ileride lisans değişikliği/çift lisans (ticari) gerekiyorsa gerekli; katkı sürtünmesi yaratır. Karar: K-04 (Doküman 16).

## 8. Sürdürülebilirlik

- Bakımcı tükenmişliği riskine karşı: açık kapsam, issue triyajı rotasyonu, otomasyon (CI, label bot), "hayır" diyebilme politikası.
- Sponsorluk/gelir şeffaflığı (Doküman 10).
- Terk edilme planı: ana depo yönetimi bir organizasyon altında (kişisel hesap değil), ≥ 2 maintainer ile yayın yetkisi.

## 9. Kullanıcı dokümantasyonu

Site: Başlangıç, özellik rehberleri, SSS/sorun giderme, gizlilik, sürüm notları, katkı rehberi, widget/tema geliştirme kılavuzu (Faz 5).

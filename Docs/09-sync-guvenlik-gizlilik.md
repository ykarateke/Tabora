# 09 — Senkronizasyon, Güvenlik ve Gizlilik

## 1. Gizlilik ilkeleri

1. **Varsayılan: sıfır giden istek, sıfır telemetri, hesap yok.**
2. Veri cihazdadır; dışarı çıkış yalnızca kullanıcının açıkça etkinleştirdiği özelliklerle olur.
3. Her ağlı özellik: ne gider (alan adı/şehir/URL), kime gider, nasıl kapatılır → ayarlarda tek yerde ("Gizlilik" sekmesi, canlı liste).
4. Üçüncü taraf takip/analitik SDK **yok**; üçüncü taraf font/CDN **yok** (her şey pakette).
5. Gizlilik politikası sade dilde, repoda ve sitede yayınlanır.

### Ağlı özellikler tablosu

| Özellik | Giden veri | Varsayılan |
|---------|-----------|:----------:|
| Arama | Sorgu → seçilen arama motoru (tarayıcıdan sayfa gezintisi gibi) | Kullanıcı eylemi |
| Arama önerileri (F-24) | Yazılan metin → motor | Kapalı |
| Hava (F-34) | Şehir/koordinat → hava API'si | Widget eklenince, uyarıyla |
| RSS (F-38) | Kaynak alan adı istekleri | Kullanıcı ekleyince |
| ICS (F-35) | ICS URL | Kullanıcı ekleyince |
| Günlük duvar kağıdı | Sağlayıcı istekleri | Kapalı |
| Başlık/favicon çekme (ağ) | Link alan adı | Kapalı |
| Sync (Cloud/WebDAV) | Şifreli paketler | Kapalı |
| Hata raporu (F-87) | Anonim hata özeti | Kapalı |

## 2. Chrome Web Store politika uyumu (2026)

Chrome Web Store, 2026 politika güncellemesinde (duyuru 1 Temmuz 2026, uygulama **1 Ağustos 2026** olarak bildirildi) *Limited Use* ve tek amaç kurallarını sıkılaştırdı. Tabora için sonuçlar:
- Toplanan her veri **tek amaca kesin gerekli** olmalı; veri toplama belirgin şekilde açıklanmalı; sonradan veri işleme değişirse kullanıcıya proaktif bildirilmeli.
- Reklam amaçlı kullanım, reklam ağlarına/veri simsarlarına aktarım yasak → Tabora'da zaten yok.
- Limited Use uyum beyanı, eklentiye ait web sitesinde (ana sayfa linki) yayınlanmalı → `apps/site` içinde sayfa.
- Uzaktan kod yasağı (MV3) → widget SDK paket içi/yerel.
- Ücretli özellikler **mağaza kaydında açıklanmalı** (Doküman 10).
> Yayın öncesi canlı politika sayfaları yeniden okunur; bu özet tarihli bir araştırmadır.

## 3. Senkronizasyon tasarımı

### 3.1 Katmanlar
1. **Ayar aynası:** `storage.sync` (küçük alt küme; tarayıcı hesabıyla otomatik).
2. **Veri sync'i (opsiyonel):** op-log tabanlı, adaptör arayüzü: `push(ops)`, `pull(since)`, `snapshot()`.
3. **Adaptörler:** Dosya/klasör (File System Access), WebDAV/S3, Tabora Cloud.

### 3.2 Protokol (özet)
- Her cihaz `deviceId` + **HLC** (hibrit mantıksal saat) ile işlem üretir.
- Op-log parçalı (chunk) ve **şifreli paketler** halinde adaptöre yazılır: `ops/<deviceId>/<seq>.bin`; periyodik **snapshot** ile op-log sıkıştırılır.
- Alma: yeni paketler indirilir, çözülür, HLC sırasıyla uygulanır; alan-düzeyi LWW; silme = tombstone (30 gün saklanır).
- İdempotent uygulama (`opId` tekrarı yok sayılır); kısmi/başarısız senkron güvenle yeniden denenir.
- Sıralama için fractional index; çakışmalı not metni → çakışma kopyası (veri kaybı yok).
- Çevrimdışı: yerel yazma her zaman başarılı; senkron arka planda, `alarms` + sayfa açılışı tetikleyici.

### 3.3 Hata senaryoları
| Durum | Davranış |
|-------|----------|
| Ağ yok | Kuyruk birikir, rozet "beklemede" |
| Saat kayması | HLC düzeltir; aşırı kayma (> 24 s) uyarı |
| Çakışan silme/düzenleme | Tombstone kazanır, çöp kutusundan geri alınabilir |
| Bozuk paket | Atlanır, tanılama günlüğü, snapshot'tan toparlama |
| Şema sürümü uyumsuz | Eski cihaz salt-okuma + "güncelle" uyarısı |

## 4. Uçtan uca şifreleme (E2EE) — Cloud/WebDAV/Dosya

- Anahtar türetme: kullanıcı parolası → **Argon2id** (WASM, `wasm-unsafe-eval` gerektirir) veya PBKDF2-SHA256 (≥ 600k iterasyon, Web Crypto yedeği). Karar: Argon2id tercih, PBKDF2 yedek.
- Şifreleme: **AES-256-GCM** (Web Crypto), paket başına rastgele 96-bit nonce; AEAD ile bütünlük.
- Anahtar hiyerarşisi: parola → *master key* → *data key* (rotasyon mümkün). Sunucu yalnızca şifreli blob ve opak meta görür.
- **Kurtarma anahtarı** (ilk kurulumda gösterilir/indirilir); kaybedilirse veri kurtarılamaz — kullanıcıya açıkça söylenir.
- Anahtar saklama: bellek (`storage.session`) varsayılan; "oturum açık kal" seçeneğinde `storage.local`'da *wrapped* olarak.
- Kendi kripto *yazılmaz*; gözden geçirilmiş kütüphaneler/Web Crypto kullanılır; tasarım dış güvenlik incelemesine açılır (açık kaynak avantajı).

## 5. Tehdit modeli (STRIDE özeti)

| Tehdit | Örnek | Önlem |
|--------|-------|-------|
| XSS / enjeksiyon | Not Markdown'ı, özel CSS, içe aktarılan başlıklar | Sanitize, CSP, `textContent`, şema doğrulama |
| Zararlı içe aktarma dosyası | Dev JSON, `__proto__` kirletme | Boyut sınırı, JSON Schema, güvenli ayrıştırma, `Object.create(null)` yaklaşımı |
| `javascript:`/`data:` link | Bozuk link, çalıntı yedek | URL şema izin listesi |
| Widget/3. taraf kod | Kötü niyetli widget | Sandboxed iframe, izin bildirimi, uzaktan kod yok, inceleme |
| Aşırı izin | Sızıntı riski | Optional izinler, host izni alan adı bazlı |
| Tedarik zinciri | Zararlı npm bağımlılığı | Kilit dosyası, `npm audit`/Dependabot, minimum bağımlılık, SBOM, imzalı sürüm |
| Sync sunucu ele geçirme | Veri sızıntısı | E2EE; sunucu düz veri görmez |
| Hesap/parola kaybı | Veri kaybı | Kurtarma anahtarı, yerel yedekler |
| Yerel erişim (paylaşılan PC) | Sayfa gizliliği | "Gizli sayfa" yalnızca gizleme (şifreleme değil) olduğu açıkça belirtilir; E2EE dışa aktarma |
| Mağaza hesabı ele geçirme | Zararlı güncelleme | 2FA, yayın hesabı korumaları, imzalı derleme, tekrarlanabilir build |

## 6. Mağaza veri açıklama taslağı (Chrome "Privacy practices")

- Toplanan veri türü: **Yok** (varsayılan). Tabora Cloud etkinse: hesap e-postası (kimlik doğrulama için), şifreli blob (içeriği okunamaz).
- Satış/aktarım: yok. Reklam: yok. Kredi/borç kararı: yok.
- Limited Use uyum beyanı: site ana sayfasında link.

## 7. Güvenlik süreçleri

- **Güvenlik bildirimi:** `SECURITY.md` — özel iletişim kanalı/GitHub Security Advisories, 90 gün koordineli ifşa.
- **Bağımlılık hijyeni:** küçük ve denetlenen bağımlılık seti (Doküman 11), Dependabot/Renovate, lisans taraması.
- **Kod taraması:** CodeQL/semgrep, secret tarama, CI'da zorunlu.
- **Derleme:** sabit bağımlılık, tekrarlanabilir build, sürüm artefaktları için checksum/imza.
- **Dış denetim:** v1.0 öncesi sync/kripto tasarımı için bağımsız inceleme (bütçeye bağlı) veya topluluk incelemesi çağrısı.

## 8. Kullanıcı hakları

Tüm veriyi **tek tıkla dışa aktarma** (F-70) ve **tek tıkla silme** (yerel + Cloud hesabı varsa uzak) — KVKK/GDPR uyumlu. Cloud'da hesap silme ve veri silme 30 gün içinde kalıcı (yedekler dahil).

# 06 — Özellik Spesifikasyonları

Her bölüm: **Davranış → Kenar durumları → Kabul testleri**. ID'ler Doküman 03 ile eşleşir.

## 1. Sayfalar (F-01)
**Davranış:** Üst şeritte sekmeler; `+` yeni sayfa ekler ve ad alanına odaklanır. Çift tık / `F2` ile yeniden adlandır. Sürükle-bırak ile sıralanır. Sağ tık: çoğalt, simge/renk, sil. Son kullanılan sayfa hatırlanır; `Alt+1…9` ile geçiş.
**Kenar:** Son sayfa silinemez. Boş ad → "Sayfa N". 50 sayfa sınırı (uyarı). Sayfa silme 10 sn geri alınabilir ve çöp kutusuna gider.
**Test:** Sırala→yenile→sıra korunur; çoğaltılan sayfanın tüm grup/linkleri yeni ID'lerle kopyalanır.

## 2. Gruplar ve Linkler (F-02–F-08)
**Davranış:** Grup başlığı tıklanınca daralır; `+` ile link ekle (satır içi: URL yapıştır → başlık/ikon otomatik). Link satırına sağ tık: düzenle, kopyala, yeni sekmede aç, taşı, sil, etiketle.
**URL yapıştırma akışı:** `https://` yoksa eklenir; başlık için önce yerel kaynak (açık sekme/yer imi başlığı, izin varsa), yoksa alan adı kullanılır; ağdan başlık çekme **kapalıdır** (gizlilik) — opsiyonel ayar.
**Kenar:** Tekrarlı URL → uyarı + "yine de ekle". Çok uzun başlık kırpılır (tooltip tam). Emoji/ikon değişimi anlık. `javascript:`/`data:` reddedilir. Sürüklerken hedef grup vurgulanır; klavyeyle `Alt+↑/↓/←/→` taşıma.
**Test:** 500 link render süresi; sürükle-bırak sonrası `order` doğru; toplu silme + geri alma.

## 3. Arama ve Komut Paleti (F-20–F-26)
**Arama kutusu:** Enter → seçili motorda arar. Giriş bir URL gibiyse (alan adı/şema) doğrudan gider. Bang öneki (`yt kedi`) → ilgili motor. Boş sorgu + Enter → hiçbir şey yapmaz.
**Motor şablonu:** `https://…?q={q}`; `{q}` URL-encode edilir. Özel motor eklerken şablon doğrulanır (`{q}` zorunlu, şema https).
**Palet (`Ctrl/Cmd+K`, `/`):**
- Kaynak sırası: Tabora linkleri → sayfalar/gruplar → eylemler → (izinliyse) yer imleri, sekmeler, geçmiş.
- Sıralama: bulanık skor × (tıklama sıklığı, yenilik) ağırlığı; başlık > etiket > URL.
- Önek filtreleri: `>` eylemler, `#` etiket, `@` sayfa, `tab:` sekmeler.
- Klavye: ↑/↓, Enter (aç), `Ctrl/Cmd+Enter` (yeni sekme), `Esc`.
**Adres çubuğu odağı (F-26):** Chromium yeni sekmede odağı adres çubuğuna verir; eklenti bunu çalamaz/çalmamalıdır. `/` veya tıklamayla arama alanına geçilir. Firefox'ta `browser_specific_settings`/`omnibox` kısıtları Doküman 08'de.
**Kenar:** İzin reddi → ilgili kaynak sessizce atlanır, palette "izin ver" ipucu. Çok sonuç → ilk 50, sanal liste.
**Test:** Türkçe `ı/İ/ş/ğ` büyük-küçük harf duyarlılığı; 5.000 öğe 50 ms.

## 4. Widget'lar (F-30–F-43)
Ortak: kayıt sistemi, boyut ızgarası (1×1…4×4), ayar çarkı, sayfa başına örnekler, "gizle" ve "sil", yükleme hatasında kart içi hata + yeniden dene.
- **Saat:** 12/24 s, saniye aç/kapa, çoklu saat dilimi (IANA), tarih biçimi yerelden (`Intl`).
- **Todo:** Çoklu liste, Enter ile ekle, sürükle sırala, tamamlananı gizle, bitiş tarihi (renk ipucu), yinelenen görev (P2).
- **Notlar:** Markdown (kalın, liste, kod, bağlantı), otomatik kaydet (500 ms debounce), sanitize render.
- **Hava:** Open-Meteo benzeri anahtarsız API; manuel şehir veya konum izni; 30 dk önbellek; ağ yoksa son veri + "güncel değil" rozeti. **Ağ isteği olduğu için varsayılan kapalı**, ilk eklemede gizlilik notu.
- **Takvim:** ICS URL (salt-okur), yinelenen olay ayrıştırma, saat dilimi doğru; OAuth kullanılmaz.
- **Pomodoro:** 25/5/15 varsayılan, ayarlanır; sekme arka planda iken `alarms` ile doğru süre; bildirim izni opsiyonel; durum yenilemeden sağ çıkar (`storage`).
- **RSS:** optional host izni (her kaynak alan adı için), arka planda `alarms` ile 30–60 dk yenileme, OPML içe aktarma, okundu durumu.
- **Sayaçlar/alışkanlık:** geri sayım + gün zinciri (streak).
**Test:** Her widget için ayar şeması doğrulama, boş/hatalı veri, yerelleştirme.

## 5. Sekme Oturumları (F-50–F-55)
**Kaydet:** Popup/palet "Bu pencereyi kaydet" → ad (varsayılan tarih) → seçenek "Sekmeleri kapat". Sabitlenmiş sekmeler ve sekme grupları korunur.
**Geri yükle:** Tümü / seçili; "yeni pencerede" varsayılan; çok sekmede (>30) onay + `discarded` olarak açma seçeneği (bellek).
**Gizlilik:** `chrome://` ve gizli pencere sekmeleri kaydedilmez.
**Kenar:** Aynı URL tekrarı seçenekle atlanır; kaydetme sırasında pencere kapanırsa kısmi kayıt yok (atomik).
**İzin:** `tabs` izni **optional**; ilk kullanımda istenir, gerekçe gösterilir.

## 6. Duvar Kağıdı ve Tema (F-60–F-67)
- **Galeri:** yerleşik 12–20 telifsiz (CC0/kendi) görsel, WebP/AVIF, ≤ 400 KB; lisans/atıf bilgisi repo içinde (`ASSETS.md`).
- **Yükleme:** sürükle-bırak/dosya seç; PNG/JPEG/WebP/AVIF; ≤ 20 MB; `createImageBitmap` + canvas ile ≤ 2560 px WebP'ye indirgeme; EXIF konum verisi **temizlenir**; blurhash ve baskın renk çıkarılır.
- **Günlük/sağlayıcı (opsiyonel):** Bing/Unsplash vb. — ağ + atıf zorunlu, varsayılan kapalı; görsel yerel önbelleğe alınır.
- **Otomatik kontrast:** baskın/ortalama parlaklık → kart cam opaklığı ve metin rengi uyarlanır; WCAG AA 4.5:1 doğrulaması (Doküman 07 §5).
- **Tema belirteçleri:** `--bg`, `--surface`, `--text`, `--accent`, `--radius`, `--glass-blur`, `--glass-opacity`, `--font`, `--density`; JSON şemalı tema paketi (F-63).
- **Özel CSS (F-65):** yalnızca `newtab` bağlamında, `<style>` sanitize (uzaktan `@import`/`url()` engellenir), kapatma düğmesi ("güvenli mod": `?safe=1`).
**Test:** Çok büyük/bozuk görsel, EXIF, animasyonlu GIF reddi, açık duvar kağıdında okunabilirlik.

## 7. İçe/Dışa Aktarma ve Yedek (F-70–F-72)
- **Dışa aktar:** tek tıkla JSON (+ ZIP seçeneği), isteğe bağlı parola ile şifreleme (AES-GCM).
- **İçe aktar:** dosya türü otomatik algılama → **önizleme** (kaç sayfa/grup/link) → mod: *Birleştir* / *Yeni sayfa olarak ekle* / *Değiştir (yedek alarak)*.
- **Desteklenen kaynaklar:** Tabora JSON, Netscape yer imi HTML (tüm tarayıcılar), Raindrop (HTML/CSV), Toby (JSON), Tabliss/Bonjourr (JSON ayar yedeği — yalnızca link/tema kısımları), OPML.
- **Otomatik yedek:** `alarms` ile günlük; son N (varsayılan 7); büyük işlemlerden (içe aktarma, migrasyon, sync çakışması) önce anlık yedek.
- **Test:** dışa→içe round-trip özdeşliği; bozuk dosya reddi ve hata mesajı; 10.000 link içe aktarma < 5 sn.

## 8. Sync (F-73–F-77)
Mod seçimi: *Kapalı (varsayılan)* · *Tarayıcı sync (yalnızca ayarlar)* · *Dosya/klasör* · *WebDAV/S3* · *Tabora Cloud*.
Akış: op-log artımlı gönderim → uzaktan paket (şifreli) → alma → HLC ile birleştirme → UI yenileme. Ayrıntı ve tehdit modeli: Doküman 09.
**Kenar:** Çevrimdışı birikim; saat kayması (HLC); iki cihazda eşzamanlı sayfa silme/düzenleme (tombstone kazanır, geri alma önerilir); anahtar kaybı (kurtarma anahtarı).

## 9. Ayarlar, Onboarding, Kısayollar (F-80–F-83)
- **Onboarding:** 3 adım — (1) dil/tema, (2) şablon veya yer imi içe aktarma (izinli), (3) arama motoru. Atlanabilir. Veri ve izin açıklaması tek ekranda.
- **Ayarlar bölümleri:** Genel · Görünüm · Arama · Widget'lar · Oturumlar · Veri & Sync · Kısayollar · Gizlilik · Gelişmiş · Hakkında (sürüm, lisans, kaynak kodu, hata raporu kopyala).
- **Kısayollar:** `/` ara · `Ctrl/Cmd+K` palet · `N` yeni link · `G` yeni grup · `Alt+1..9` sayfa · `?` kısayol yardımı · `Esc` kapat. Çakışmalar uyarılır; tarayıcı komut kısayolları (`commands`) ayrı yönetilir.

## 10. Popup / Bağlam Menüsü (F-91)
- **Popup:** mevcut sekmeyi ekle (sayfa+grup seçici, başlık düzenle, etiket), oturumu kaydet, aç/kapat Tabora.
- **Sağ tık:** "Tabora'ya ekle" (sayfa/bağlantı/seçili metin→not). Varsayılan hedef: son kullanılan grup.
- **İzin:** `activeTab` + `contextMenus`; geniş host izni yok.

## 11. Ayarlar Menüsü (uygulandı, ilk sürüm)
Sağ alttaki ⚙ düğmesi sağdan açılan bir ayarlar çekmecesi açar (`Esc`/✕ ile kapanır). Değişiklikler anında uygulanır ve kaydedilir.
- **Arka plan paletleri:** Mürekkep, Okyanus, Orman, Gün Batımı, Mor Gece, Gül Kurusu. Palet hem CSS renklerini hem Three.js gökyüzü renklerini değiştirir (tek kaynak: `src/palettes.ts`).
- **Tema:** Otomatik (06:30–17:30 açık, diğer saatler koyu) / Açık / Koyu. Sabit tema seçilirse gökyüzü de hep gündüz ya da hep gece kalır.
- **Animasyonlu manzara:** kapalıyken Three.js hiç yüklenmez, düz gradyan gösterilir (en az bellek).
- **Arama motoru:** Google, DuckDuckGo, Brave, Bing.
- **Veri:** JSON yedek indir/yükle (`format: tabora-export`, `formatVersion: 1`, Docs/05 §5). İçe aktarma doğrulanır, URL'ler yeniden normalize edilir, onay sonrası mevcut veriyi değiştirir.
- Düzenleme modu artık sekme satırının sağındaki "Düzenle / Bitti" düğmesindedir.
- Geliştirme kolaylığı: `newtab.html?saat=18.5` ile saat, `#ayarlar` ile açık ayar menüsü önizlenir.

## 12. Kendi arka plan görselin (uygulandı, ilk sürüm)
Ayarlar → Arka plan: "Görsel yükle" (dosya seç ya da çekmeceye sürükle-bırak). PNG/JPEG/WebP/AVIF, ≤ 25 MB.
- **İşleme:** uzun kenar ≤ 2560 px'e küçültülür ve WebP'ye yeniden kodlanır (EXIF/konum verisi silinir). Görsel yalnızca **IndexedDB**'de durur, yeni izin gerekmez.
- **Renk uyumu:** görselden ortalama renk, baskın renk, vurgu rengi (chroma tabanlı) ve parlaklık çıkarılır. Cam zemini, metin rengi ve vurgu görselden türetilir; metin/cam kontrastı ≥ 6:1, vurgu ≥ 3:1 olacak şekilde ayarlanır. Tema "Otomatik"te görselin parlaklığına göre açık/koyu seçilir.
- **Ayarlar:** Karartma (0–70 %) ve Bulanıklık (0–20 px) kaydırıcıları; "Kendi görselim" kartı, hazır paletlere dönünce silinmez; "Kaldır" ile silinir.
- **Hız/bellek:** görsel modunda Three.js hiç yüklenmez. Açılışta küçük bir yer tutucu (24×15) anında boyanır, gerçek görsel yumuşakça biner.
- **Sınırlar:** tek görsel; görsel yedek dosyasına girmez (yalnızca renk bilgisi girer); IndexedDB temizlenirse "Görsel bulunamadı" uyarısıyla palet manzaraya dönülür.

## 13. Izgara, sürükle-bırak, link formu ve widget galerisi (uygulandı, ilk sürüm)
**Düzenleme modeli:** Global "Düzenle" modu kaldırıldı. Kontroller kartlarda hep hazır (hover'da belirir, klavyeyle erişilir). Silmeler `confirm()` yerine anında uygulanır ve 6 sn'lik "Geri al" bildirimi verir (grup, link, widget, sayfa).
- **Izgara:** sayfa = sıralı öğe listesi (grup ya da widget). Boyut S/M/L = 1/2/3 sütun; sütun sayısı genişliğe göre (≥ 300 px/sütun). Masonry gibi boşluksuz yerleşim `ResizeObserver` ile satır ölçülerek yapılır. Eski veriler "Küçük" (1 sütun) olarak taşınır.
- **Grup kartı:** başlık (çift tık = yeniden adlandır), her zaman görünür **＋**, hover'da **⋯** menüsü (yeniden adlandır, Liste/Karo, boyut, başa/sona al, sil). Görünüm grup başına: Liste (ikon + ad + soluk açıklama) ya da Karo (büyük ikon + ad).
- **＋ link formu (kartın içinde açılır):** Adres, Ad (adres yazılınca otomatik dolar, elle değiştirilebilir), Açıklama, İkon (Otomatik favicon / Emoji / kendi görselin → 96×96 WebP). Enter ekler, Ctrl/Cmd+Enter ekleyip yenisini açar, Esc iptal. Aynı form düzenleme için de açılır (✎). `javascript:`/`data:` adresleri reddedilir.
- **Sürükle-bırak (yerel HTML5):** link (aynı grupta sırala, başka gruba taşı), kart/widget (ızgarada sırala), sayfa sekmesi (sırala). Linki ya da kartı bir **sayfa sekmesine bırakınca** o sayfaya taşınır (sekme üstünde 600 ms beklenirse sekme açılır). Dokunmatik desteklenmez.
- **Klavye:** kart başlığında `Alt+←/→/↑/↓` kartı, link üzerinde `Alt+↑/↓` linki taşır.
- **Widget galerisi:** ☰ menüsü ya da ızgaradaki "＋ Widget". Altı widget: Saat ve tarih (12/24 s, saniye, ek saat dilimleri), Yapılacaklar, Notlar (düz metin, 20 KB), Pomodoro (bitiş zamanı saklanır, yenilemede devam eder), Sayaç (hedef tarihe kalan), Hava durumu (Open-Meteo; şehir adı open-meteo.com'a gider, ilk eklemede gizlilik notu, 30 dk önbellek, konum izni istenmez). Her widget ayrı parçada yüklenir. Yeni widget = `src/widgets.ts` meta + `entrypoints/newtab/widgets/*.tsx` bileşeni.
- **Veri biçimi:** `Page.items` (grup + widget). Eski `Page.groups` ilk açılışta çevrilir ve `pages:v1-yedek` anahtarına bir kez yedeklenir. Dışa aktarma `formatVersion: 2`; v1 yedekleri de okunur.
- **Sınırlar:** Notlar'da Markdown yok; hava widget'ı üçüncü taraf servise bağlı; sürükleme dokunmatikte yok; geri al tek seviyeli.

## 14. İkon paketi ve serbest yerleşim (uygulandı)
- **İkonlar:** arayüzde emoji/yazı simgesi yoktur; hepsi Tabler Icons'tan gelir (lisans notu `ASSETS.md`). Arama motoru logoları: Google ve Bing Tabler'den, DuckDuckGo ve Brave Simple Icons'tan (CC0). Hava durumu kodları ve widget galerisi de ikon kullanır.
- **Link ikonu seçici:** link formunda Otomatik / İkon / Görsel. "İkon" tüm Tabler paketini (5.500+ ikon, 378 marka) arama kutulu bir seçicide açar; paket ilk açılışta yüklenir (ana açılışı yavaşlatmaz). Seçilen ikon küçük bir SVG olarak linkle saklanır ve **tek renk** çizilir: metin rengini alır, tema/palet değişince uyumlu kalır. Eski emoji ikonlar kaldırıldı.
- **Serbest yerleşim (varsayılan):** kart ve widget'lar sayfada istenen yere bırakılır (sütun + 20 px'e oturan y). Bırakma sırasında kesik çizgili gölge hedefi gösterir. Çakışan kart aşağı itilir; **kullanıcının istediği konum saklanır, itilmiş konum saklanmaz** (kart küçülürse alttakiler eski yerine döner). Boş alan korunur, sayfa uzar. Klavye: `Alt+←/→` bir sütun, `Alt+↑/↓` 40 px.
- **Otomatik düzen:** Ayarlar → Düzen → Otomatik; boşluksuz diziliş ve aralara ekleme (eski davranış). Eski veriler ilk açılışta mevcut görünümle serbest konuma çevrilir.
- **Sınır:** konum sütun sayısına bağlıdır; farklı pencere genişliğinde düzen kıskaçlanır ve gerekirse aşağı itilir, çakışma olmaz.

## 15. Kart ölçüleri (güncelleme)
Kartlar **290 px sabit genişlikte** sütunlardır (aralarında 16 px); sütun sayısı pencere genişliğine göre belirlenir (1680 px pencerede 5, 1280 px'te 3) ve ızgara ortalanır, üst çubuk aynı genişliğe hizalanır. Kart: 20 px köşe, kalın sans başlık (16 px / 700), link satırı 28 px (16 px / 600), 20 px ikon, sağ üstte hep görünen "+" ve "···". Boyutlar S/M/L = 1/2/3 sütun (290 / 596 / 902 px); tüm widget'lar tek sütunla başlar. Serbest yerleşimde y 8 px'e oturur.

## 16. Kart görünümü ayarları (uygulandı)
Ayarlar → **Kartlar**: kart ve widget'ların, sayfa hapının, arama çubuğunun ve sağ alt düğmelerin ortak "cam" stili.
- **Hazır stiller:** Cam (varsayılan), Buzlu, Mat, Şeffaf, Koyu cam. Değerler bir ön ayarla eşleşmezse "Özel ayar" yazar.
- **İnce ayar:** Saydamlık (%10–100), Bulanıklık (0–40 px), Köşe (0–32 px), Kenarlık ve Gölge anahtarları, Renk (temadan, 7 hazır renk ya da serbest renk seçici). Anında uygulanır ve kaydedilir; dışa aktarmaya girer.
- **Okunabilirlik:** yazı rengi, kartın arkadaki görselle birleşmiş etkin rengine göre otomatik seçilir (koyu kartta açık yazı). Seçilen yazı kontrastı çok düşükse Ayarlar'da uyarı çıkar (en kötü durumda bile ≥ 4,2 sağlanır).
- **Opak yüzeyler** (menüler, link formu, ikon seçici, ayar çekmecesi, galeri, bildirim) kart ayarından etkilenmez ve her zaman tema renginde kalır; koyu bir kartın içinde açılan form da okunaklıdır.
- Not: bulanıklık, derleme sırasında CSS küçültücü önekisiz `backdrop-filter`'ı silip yalnızca `-webkit-` önekliyi bıraktığı için bir süre uygulanmıyordu; kaynaktan önekli satırlar kaldırıldı, küçültücü öneki kendisi ekliyor.

## 17. Kart başına renk ve açılış (uygulandı)
- **Kart rengi:** her grup ve widget kartının ⋯ menüsünde **Renk** satırı: "Genel" (genel kart rengini izler), 7 hazır renk ve serbest renk seçici. Renk seçilince **Zemin / Şerit / İkisi** seçilir: Zemin kartın zeminini boyar (genel saydamlık ve bulanıklık korunur, yazı rengi otomatik okunaklı seçilir); Şerit kartın üstüne 5 px renkli şerit çizer; İkisi her ikisini yapar. Kayıt `item.color` + `item.tint` olarak yedeğe girer.
- **Açılış:** eskiden önce hand-drawn SVG manzara görünüp ardından Three.js shader'ı üstüne biniyordu (ikisi farklı resim). Artık: ayarlar `localStorage` aynasından senkron okunur (doğru palet/arka plan ilk renderdan itibaren), Three.js parçası storage/render ile paralel indirilir, ilk boyamada o saat ve palete uygun **gökyüzü gradyanı** gösterilir ve shader hazır olunca 350 ms'de üstüne biner. SVG manzara yalnızca WebGL açılamazsa yedek olarak kalır; animasyon kapalıyken Three.js hiç indirilmez.
- **Menüler** (⋯, motor listesi, sağ alt menü) tam opaktır: kartın bulanık camı içinde açıldıklarında alttaki komşu kartı bulanıklaştıramadıkları için yazı sızıyordu.


## 18. Kart yazı stili ve serbest genişlik
- **Yazı stili** (`src/typestyle.ts`): başlık/link kalınlığı (400–800), başlık/link boyutu, link satır aralığı. Varsayılan eskisinden ince (başlık 600, link 500). Genel ayar: Ayarlar > Kartlar > Yazı; kart başına üstüne yazma: kart menüsü > Yazı ("Genele dön" ile temizlenir). Değerler CSS değişkeni (`--t-tw/--t-lw/--t-ts/--t-ls/--t-gap`) olarak kökte ya da kartta uygulanır.
- **Serbest genişlik**: `Item.span` (1–8 sütun). Kartın sağ kenarındaki tutamaçtan sürüklenir, sütuna oturur, çakışan kartlar `layout.resolve` ile alta itilir. Menüdeki Küçük/Orta/Büyük `span`'ı temizleyip eski `size` değerine döner; özel genişlikte hiçbiri seçili görünmez.
- Yükseklik içerikten gelir, elle ayarlanamaz.

### 18.1 Sütundan dar kartlar
Genişlik tutamacı artık sürekli piksel ayarlar: `Item.w` (grup en az 150 px, widget en az 200 px). Sütun genişliğinin (±10 px) katına yaklaşınca yapışır ve `w` yerine `span` yazılır, böylece düzen hizalı kalır. Dar kart yerleşimde yine en az 1 sütunluk yer tutar (yandaki kart aynı sütuna girmez). Link ekleme formu dar kartta en az 232 px genişliğinde açılır. Boyut menüsündeki Küçük/Orta/Büyük `w` ve `span`'ı temizler.


## 19. Ayarlar penceresi
Ayarlar ekranın ortasında popup olarak açılır (Esc, dış alan ya da × ile kapanır). Solda sekmeler: Görünüm, Kartlar, Düzen ve arama, Bölge ve biçim, Veri, Hakkında. Son açık sekme oturum boyunca hatırlanır. Dar ekranda (<720 px) tam ekran olur, sekmeler üste geçer.

## 20. Bölge ve biçim
`Settings.region` (`src/region.ts`): saat biçimi (24/12), tarih sırası (GG/AA/YYYY, AA/GG/YYYY, YYYY-AA-GG), hafta başlangıcı (Pzt/Paz), sıcaklık birimi (°C/°F). **Otomatik algıla** açıkken değerler tarayıcı dilinden (`navigator.language`, `Intl`) çıkarılır; Gelişmiş alanından bir seçeneğe dokunmak elle moda geçirir. Saat widget'ı, hava durumu (önbellek °C kalır, gösterim çevrilir), sayaç ve takvim bu ayarı kullanır. Saat widget'ındaki ayrı "24 saat" kutusu kaldırıldı.

**Takvim widget'ı:** aylık görünüm, bugün vurgulu, ay gezinme, başlığa tıklayınca bugüne döner; gün sırası hafta başlangıcına uyar.

## 21. Yer imlerini içe aktarma
Veri sekmesinde iki yol: **Tarayıcı yer imlerinden** (isteğe bağlı `bookmarks` izni, tıklayınca bir kez istenir) ve **HTML dosyasından** (Chrome/Brave/Firefox "Yer imlerini dışa aktar", izin gerekmez). Her klasör bir gruba dönüşür (iç içe klasör "Üst / Alt" adıyla), yalnızca http/https adresler alınır (bookmarklet, chrome:// vb. atlanır), tekrar eden adresler bir kez eklenir. Önizlemede klasörler seçilir; hedef yeni sayfa ya da bu sayfa. İşlem yalnızca ekler, hiçbir veriyi silmez ve geri alınabilir.

## 22. Hakkında
Sürüm (manifestten) ve İletişim satırı. İletişim adresi `src/about.ts` içindeki `SUPPORT_URL` ile verilir; boşken "Yakında" görünür.


## 23. Parsel ızgarası (kesin düzen)
Serbest piksel düzeni kaldırıldı (kart itme, sağa-sola kayma, kilitli kartın oynaması buradan geliyordu). Ekran sabit hücrelere bölünür: sütun birimi ≈ 86 px (pencereye göre esner, `cols = round((genişlik+16)/(86+16))`, en az 6), satır birimi 24 px, aralık 16 px. Her kart tamsayı hücreyle tanımlanır (`at: {c, r, w, h}`); 3 hücre ≈ eski 290 px kart, 2 hücre ≈ 190 px (en küçük grup), widget en az 3.
- **Hiçbir kart başka kartı itmez.** Bırakılan kart hedef doluysa hedefe en yakın boş yere iner (sürüklerken kesikli hayalet iniş yerini gösterir). Boyutlandırma komşuya çarpınca durur.
- **Kilitli kart asla oynamaz:** yerleşimde öncelik kilitlilerdedir; pencere daralıp genişleyince bile kayıtlı hücresinde kalır. Diğerleri yalnızca görünümde yeniden akar, kayıtlı konumlar değişmez (geri dönüşümlü).
- Sürüklerken/boyutlandırırken parseller nokta ızgarası olarak görünür. Boyutlandırma: sağ kenar, alt kenar, köşe tutamacı. Alt sınır: grup 2×4, widget 3×4 hücre.
- **Yükseklik:** içerik büyüyünce kart, altı boşsa kendiliğinden uzar; altı doluysa kendi içinde kaydırılır. Kart menüsünde "Yüksekliği sığdır" içeriğe göre küçültür/büyütür.
- Alt+oklar kartı bir hücre kaydırır (yer boşsa); "Başa al" en yakın boş (0,0), "Sona al" tüm kartların altı.
- Eski veri göç eder: `col×3 (+ox/102)`, `y/40` satır, `w px/span/size` hücre genişliği.

## 24. Kart iyileştirmeleri
Kart menüsünde **Tüm linkleri aç** (arka plan sekmeleri, 10'dan fazlada onay), **Gösterilen link** sınırı (kartta ilk N link + "N daha…"), ve yeni **Arama** widget'ı (seçilen motorla arama kutusu).

## 25. Çöp kutusu
Silinen grup, widget, link ve sayfalar `trash:v1` anahtarında 30 gün (en çok 100 kayıt) saklanır. Ayarlar > Veri > Çöp kutusu: Geri yükle, kalıcı sil, boşalt. Anlık "Geri al" kalır ve çöp kaydını da kaldırır. Geri yüklenen kart ilk boş yere yerleşir; link özgün grubuna (yoksa "Gelenler"e) döner.

## 26. Hızlı kaydet
Araç çubuğu simgesi ve Ctrl+Shift+P (macOS: Command+Shift+P): açık sekmeyi seçilen sayfa ve gruba ekler (yoksa "Gelenler"). Yalnızca http/https; aynı adres bir grupta tekrar eklenmez. İzin: `activeTab` (yalnızca tıklama/kısayolda). Yeni sekme açıksa popup'ın yazdığı değişikliği otomatik benimser (kullanıcı bir alana yazıyorsa bekler).

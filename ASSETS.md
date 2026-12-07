# Varlıklar ve lisanslar

## İkonlar
- **Tabler Icons** (MIT, © Paweł Kuna): arayüz ikonları ve link ikon seçicisindeki 5.500+ ikon. Derleme zamanında `@tabler/icons` paketinden alınır; yalnızca kullanılan ikonlar uzantıya girer, tam paket yalnızca ikon seçici açılınca yüklenir. https://tabler.io/icons
- **Simple Icons** (CC0-1.0): yalnızca DuckDuckGo ve Brave arama motoru logoları (`src/icons/brands/`). Tabler'de bu iki marka yoktur. https://simpleicons.org
- Marka logoları ilgili sahiplerinin ticari markasıdır; yalnızca ilgili hizmeti göstermek için kullanılır.

## Uygulama logosu
`assets/logo/tabora.svg` ve `public/icon/*.png`: Tabora için elle çizilmiştir, üçüncü taraf lisansı yoktur.

## Emoji politikası
Arayüzde emoji ya da yazı simgesi (✕, ＋, ⋯ vb.) kullanılmaz; tüm semboller ikon paketinden gelir.

## DuckDuckGo icon service

Optional runtime service (not bundled): `https://icons.duckduckgo.com/ip3/<host>.ico` supplies link icons the browser does not have. Only the host name is requested, once per site; the PNG is cached locally. Can be disabled in Settings > Data.

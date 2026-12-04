// Ayar değerlerini kelimeye çevirir: kullanıcı "400" ya da "18px" yerine "Yarı kalın", "Orta" görür. Saf, kayıtlı değerler değişmez.
export const weightLabel = (w: number) => (w <= 400 ? 'İnce' : w <= 500 ? 'Normal' : w <= 600 ? 'Yarı kalın' : w <= 700 ? 'Kalın' : 'Çok kalın');

// Başlık 13–22 px (varsayılan 16), link 12–18 px (varsayılan 14): varsayılanlar "Normal".
export const titleSizeLabel = (px: number) => (px <= 13 ? 'Çok küçük' : px <= 15 ? 'Küçük' : px <= 17 ? 'Normal' : px <= 19 ? 'Büyük' : 'Çok büyük');
export const linkSizeLabel = (px: number) => (px <= 12 ? 'Çok küçük' : px <= 13 ? 'Küçük' : px <= 15 ? 'Normal' : px <= 16 ? 'Büyük' : 'Çok büyük');

export const gapLabel = (px: number) => (px <= 1 ? 'Sıkı' : px <= 4 ? 'Normal' : px <= 8 ? 'Ferah' : 'Çok ferah');

// Kart "doluluğu" (opaklık %): yüksek değer = daha opak.
export const densityLabel = (pct: number) => (pct <= 25 ? 'Neredeyse saydam' : pct <= 50 ? 'Saydam' : pct <= 75 ? 'Yarı saydam' : pct <= 95 ? 'Yoğun' : 'Opak');
export const blurLabel = (px: number) => (px <= 0 ? 'Yok' : px <= 10 ? 'Az' : px <= 24 ? 'Orta' : 'Çok');
export const radiusLabel = (px: number) => (px <= 3 ? 'Keskin' : px <= 12 ? 'Hafif yuvarlak' : px <= 22 ? 'Yuvarlak' : 'Çok yuvarlak');

// Görsel arka plan
export const dimLabel = (pct: number) => (pct <= 0 ? 'Yok' : pct <= 15 ? 'Hafif' : pct <= 40 ? 'Orta' : 'Güçlü');
export const bgBlurLabel = (px: number) => (px <= 0 ? 'Yok' : px <= 5 ? 'Az' : px <= 12 ? 'Orta' : 'Çok');

import { hexToRgb, rgbToHex, rgbToHsl, type RGB } from './color';

export interface ImageLook { avg: string; dominant: string; accent: string; luma: number; thumb: string }

const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
const MAX_BYTES = 25_000_000;
const MAX_SIDE = 2560;

// Hata metni (Türkçe) fırlatır; başarıda küçültülmüş WebP blob + renk analizi döner.
export async function processImage(file: File): Promise<{ blob: Blob; look: ImageLook }> {
  if (!TYPES.includes(file.type)) throw new Error('Desteklenmeyen dosya türü. PNG, JPEG, WebP ya da AVIF seç.');
  if (file.size > MAX_BYTES) throw new Error('Görsel çok büyük (en fazla 25 MB).');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('Görsel okunamadı.');
  }

  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  // Canvas'tan yeniden kodlama EXIF/konum verisini siler (Docs F-60).
  const blob = await c.convertToBlob({ type: 'image/webp', quality: 0.82 });

  const look = analyze(bmp);
  bmp.close();
  return { blob, look };
}

function sample(bmp: ImageBitmap, w: number, h: number) {
  const c = new OffscreenCanvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0, w, h);
  return { data: g.getImageData(0, 0, w, h).data, canvas: c };
}

// shortcut: 4 bitlik kuantizasyon + doygunluk ağırlığı; k-means değil (Docs/plan: ileride elle vurgu seçimi).
function analyze(bmp: ImageBitmap): ImageLook {
  const { data } = sample(bmp, 48, 48);
  const bins = new Map<number, { n: number; s: RGB }>();
  const avg: RGB = [0, 0, 0];
  const px = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    const rgb: RGB = [data[i]!, data[i + 1]!, data[i + 2]!];
    avg[0] += rgb[0]; avg[1] += rgb[1]; avg[2] += rgb[2];
    const key = ((rgb[0] >> 4) << 8) | ((rgb[1] >> 4) << 4) | (rgb[2] >> 4);
    const b = bins.get(key) ?? { n: 0, s: [0, 0, 0] };
    b.n++; b.s[0] += rgb[0]; b.s[1] += rgb[1]; b.s[2] += rgb[2];
    bins.set(key, b);
  }
  const mean = avg.map((v) => v / px) as RGB;
  let dom: RGB = mean, domN = 0, acc: RGB = mean, accScore = -1;
  for (const { n, s } of bins.values()) {
    const c = s.map((v) => v / n) as RGB;
    const [, , l] = rgbToHsl(c);
    if (n > domN) { domN = n; dom = c; }
    // Vurgu: chroma (HSL doygunluğu açık/koyu renklerde yanıltır), ne çok koyu ne çok açık; sık görülenlere hafif ağırlık.
    const chroma = (Math.max(...c) - Math.min(...c)) / 255;
    const score = chroma * (1 - Math.abs(l - 0.5) * 1.2) * Math.sqrt(n);
    if (chroma > 0.2 && score > accScore) { accScore = score; acc = c; }
  }
  const luma = (0.2126 * mean[0] + 0.7152 * mean[1] + 0.0722 * mean[2]) / 255;
  return { avg: rgbToHex(mean), dominant: rgbToHex(dom), accent: rgbToHex(acc), luma, thumb: thumb(bmp) };
}

function thumb(bmp: ImageBitmap): string {
  // Anında yer tutucu: 24×15 küçük resim; senkron ayna için data: URL.
  const c = document.createElement('canvas');
  c.width = 24; c.height = 15;
  c.getContext('2d')!.drawImage(bmp, 0, 0, 24, 15);
  return c.toDataURL('image/webp', 0.5);
}

export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const rgbOf = hexToRgb;

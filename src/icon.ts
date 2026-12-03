// Link ikonu için kendi görselin: 96×96'ya kırpılıp WebP data URL'ine çevrilir (link içinde saklanır).
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];

export async function processIcon(file: File): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error('Desteklenmeyen dosya türü. PNG, JPEG, WebP ya da AVIF seç.');
  if (file.size > 5_000_000) throw new Error('Görsel çok büyük (en fazla 5 MB).');
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('Görsel okunamadı.'); }
  const S = 96, k = Math.max(S / bmp.width, S / bmp.height);
  const c = new OffscreenCanvas(S, S);
  c.getContext('2d')!.drawImage(bmp, (S - bmp.width * k) / 2, (S - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
  bmp.close();
  for (const q of [0.85, 0.6, 0.4]) {
    const blob = await c.convertToBlob({ type: 'image/webp', quality: q });
    const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(blob); });
    if (url.length < 30_000) return url;
  }
  throw new Error('Görsel çok ayrıntılı, daha sade bir görsel dene.');
}

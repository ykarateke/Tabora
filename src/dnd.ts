// Yerel HTML5 sürükle-bırak yardımcıları. dragover sırasında dataTransfer okunamadığı için yük modülde tutulur.
export type Payload = { t: 'link'; id: string } | { t: 'item'; id: string } | { t: 'page'; id: string };
const MIME = 'application/x-tabora';
let current: Payload | null = null;

// Sürükleme başlarken öğe içindeki tutma noktası: serbest düzende bırakma konumu buna göre hesaplanır.
let grabOff = { dx: 0, dy: 0 };
export const grab = () => grabOff;

export function startDrag(e: DragEvent, p: Payload, image?: HTMLElement) {
  current = p;
  document.body.classList.add('dragging');
  grabOff = { dx: 24, dy: 16 };
  if (!e.dataTransfer) return;
  e.dataTransfer.setData(MIME, JSON.stringify(p));
  e.dataTransfer.effectAllowed = 'move';
  if (image) {
    const r = image.getBoundingClientRect();
    grabOff = { dx: Math.max(0, e.clientX - r.left), dy: Math.max(0, e.clientY - r.top) };
    e.dataTransfer.setDragImage(image, grabOff.dx, grabOff.dy);
  }
}
export const endDrag = () => { current = null; document.body.classList.remove('dragging'); };
// Bırakma hedefi dışında bitse de sürükleme bayrağı temizlensin.
addEventListener('dragend', endDrag, true);
export const dragging = () => current;

// İşaretçi öğenin alt yarısında mı (y) ya da sağ yarısında mı (x)?
export const inSecondHalf = (e: DragEvent, el: HTMLElement, axis: 'x' | 'y' = 'y') => {
  const r = el.getBoundingClientRect();
  return axis === 'y' ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
};

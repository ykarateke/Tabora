import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Size } from '../../src/types';

interface Props {
  size: Size;
  onSize: (s: Size) => void;
  onFirst: () => void;
  onLast: () => void;
  onDelete: () => void;
  onClose: () => void;
  onRename?: () => void;
  view?: 'list' | 'tiles';
  onView?: (v: 'list' | 'tiles') => void;
  children?: ComponentChildren;
}

const SIZES: [Size, string][] = [['S', 'Küçük'], ['M', 'Orta'], ['L', 'Büyük']];

// Grup ve widget kartlarının ortak kart menüsü.
export function CardMenu({ size, onSize, onFirst, onLast, onDelete, onClose, onRename, view, onView, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', out);
      document.removeEventListener('keydown', esc);
    };
  }, []);
  const run = (fn: () => void) => () => { onClose(); fn(); };

  return (
    <div class="pop cardmenu" role="menu" ref={box}>
      {onRename && <button role="menuitem" onClick={run(onRename)}>Yeniden adlandır</button>}
      {view && onView && (
        <div class="row-seg" role="group" aria-label="Görünüm">
          <span>Görünüm</span>
          <div class="seg">
            <button class={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => onView('list')}>Liste</button>
            <button class={view === 'tiles' ? 'on' : ''} aria-pressed={view === 'tiles'} onClick={() => onView('tiles')}>Karo</button>
          </div>
        </div>
      )}
      <div class="row-seg" role="group" aria-label="Boyut">
        <span>Boyut</span>
        <div class="seg">
          {SIZES.map(([s, name]) => <button class={size === s ? 'on' : ''} aria-pressed={size === s} onClick={() => onSize(s)}>{name}</button>)}
        </div>
      </div>
      {children}
      <button role="menuitem" onClick={run(onFirst)}>Başa al</button>
      <button role="menuitem" onClick={run(onLast)}>Sona al</button>
      <button role="menuitem" class="danger" onClick={run(onDelete)}>Sil</button>
    </div>
  );
}

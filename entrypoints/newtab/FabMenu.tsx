import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './Icon';

interface Props {
  canDeletePage: boolean;
  onAddGroup: () => void;
  onAddWidget: () => void;
  onAddPage: () => void;
  onRenamePage: () => void;
  onDeletePage: () => void;
}

// Sağ alttaki menü düğmesi: ekleme ve sayfa işlemleri (düzenle modu yok; kartlardaki kontroller her zaman hazır).
export function FabMenu({ canDeletePage, onAddGroup, onAddWidget, onAddPage, onRenamePage, onDeletePage }: Props) {
  const [open, setOpen] = useState(() => location.hash === '#menu');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const run = (fn: () => void) => () => { setOpen(false); fn(); };

  return (
    <div class="menu-wrap" ref={box}>
      {open && (
        <ul class="pop" role="menu">
          <li role="none"><button role="menuitem" onClick={run(onAddGroup)}>Grup ekle</button></li>
          <li role="none"><button role="menuitem" onClick={run(onAddWidget)}>Widget ekle</button></li>
          <li role="none"><button role="menuitem" onClick={run(onAddPage)}>Sayfa ekle</button></li>
          <li role="none"><button role="menuitem" onClick={run(onRenamePage)}>Sayfayı yeniden adlandır</button></li>
          {canDeletePage && <li role="none"><button role="menuitem" class="danger" onClick={run(onDeletePage)}>Sayfayı sil</button></li>}
        </ul>
      )}
      <button class="fab" aria-label="Menü" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="menu-2" size={20} />
      </button>
    </div>
  );
}

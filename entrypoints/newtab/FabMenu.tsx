import { useEffect, useRef, useState } from 'preact/hooks';

interface Props {
  editing: boolean;
  canDeletePage: boolean;
  onToggleEdit: () => void;
  onAddGroup: () => void;
  onAddPage: () => void;
  onDeletePage: () => void;
}

// Sağ alttaki ☰ menüsü + düzenleme açıkken alttaki "Bitti" hapı.
export function FabMenu({ editing, canDeletePage, onToggleEdit, onAddGroup, onAddPage, onDeletePage }: Props) {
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
    <>
      <div class="menu-wrap" ref={box}>
        {open && (
          <ul class="pop" role="menu">
            <li role="none"><button role="menuitem" onClick={run(onToggleEdit)}>{editing ? 'Düzenlemeyi bitir' : 'Düzenle'}</button></li>
            <li role="none"><button role="menuitem" onClick={run(onAddGroup)}>Grup ekle</button></li>
            <li role="none"><button role="menuitem" onClick={run(onAddPage)}>Sayfa ekle</button></li>
            {canDeletePage && <li role="none"><button role="menuitem" class="danger" onClick={run(onDeletePage)}>Sayfayı sil</button></li>}
          </ul>
        )}
        <button class="fab" aria-label="Menü" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>
      {editing && (
        <div class="editbar" role="status">
          Düzenleniyor
          <button onClick={onToggleEdit}>Bitti</button>
        </div>
      )}
    </>
  );
}

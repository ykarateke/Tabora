import { useEffect, useRef } from 'preact/hooks';
import { preloadWidgets } from './widgets/registry';
import type { WidgetType } from '../../src/types';
import { WIDGET_TYPES, WIDGETS } from '../../src/widgets';
import { Icon } from './Icon';

// Widget galerisi: bir widget seçince sayfaya eklenir.
export function WidgetGallery({ onAdd, onClose }: { onAdd: (t: WidgetType) => void; onClose: () => void }) {
  useEffect(() => { preloadWidgets(); }, []); // seçilen widget ilk çizimde hazır gelsin
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);

  return (
    <>
      <div class="scrim" onClick={onClose} />
      <div class="modal" role="dialog" aria-modal="true" aria-label="Widget galerisi" tabIndex={-1} ref={box}>
        <header>
          <h2>Widget ekle</h2>
          <button class="x" onClick={onClose} aria-label="Kapat"><Icon name="x" size={16} /></button>
        </header>
        <div class="gallery">
          {WIDGET_TYPES.map((t) => (
            <button class="gal-card" onClick={() => onAdd(t)}>
              <span class="gi"><Icon name={WIDGETS[t].icon} size={28} /></span>
              <b>{WIDGETS[t].name}</b>
              <span>{WIDGETS[t].desc}</span>
              {t === 'weather' && <small>İnternet kullanır</small>}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { endDrag, startDrag } from '../../src/dnd';
import { sizeOfItem } from '../../src/grid';
import { cardVars } from '../../src/cardstyle';
import type { Size, Tint, WidgetItem } from '../../src/types';
import { WIDGETS } from '../../src/widgets';
import { CardMenu } from './CardMenu';
import { Icon } from './Icon';

interface Props {
  item: WidgetItem;
  onSize: (s: Size) => void;
  onLock: (locked: boolean) => void;
  onFit?: () => void;
  onPaint: (color: string | undefined, tint: Tint | undefined) => void;
  onDelete: () => void;
  onNudge: (axis: 'x' | 'y', dir: -1 | 1) => void;
  onFirst: () => void;
  onLast: () => void;
  children: ComponentChildren;
}

// Widget'ların ortak çerçevesi: grup kartıyla aynı başlık, sürükleme tutamacı ve kart menüsü.
export function WidgetFrame({ item, onSize, onLock, onFit, onPaint, onDelete, onNudge, onFirst, onLast, children }: Props) {
  const card = useRef<HTMLElement>(null);
  const [menu, setMenu] = useState(false);
  const meta = WIDGETS[item.type];

  const key = (e: KeyboardEvent) => {
    if (item.locked || !e.altKey || e.target !== e.currentTarget) return;
    const axis = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 'x' : e.key === 'ArrowUp' || e.key === 'ArrowDown' ? 'y' : null;
    if (!axis) return;
    e.preventDefault();
    onNudge(axis, e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1);
  };

  return (
    <article ref={card} class={`card widget${menu ? ' raised' : ''}${item.locked ? ' locked' : ''}`} style={item.color ? cardVars(item.color, item.tint) : undefined}>
      <header
        draggable={!item.locked}
        tabIndex={0}
        aria-label={`${meta.name} widget'ı. Alt ve ok tuşlarıyla taşı`}
        onDragStart={(e) => (item.locked ? e.preventDefault() : startDrag(e, { t: 'item', id: item.id }, card.current ?? undefined))}
        onDragEnd={endDrag}
        onKeyDown={key}
      >
        <span class="grip"><Icon name="grip-vertical" size={14} /></span>
        <h2>{meta.name}</h2>
        <button class={item.locked ? 'ico lock on' : 'ico lock'} aria-label={item.locked ? 'Kilidi aç' : 'Widget\'ı kilitle'} aria-pressed={!!item.locked} title={item.locked ? 'Kilidi aç' : 'Kilitle: yeri değişmesin'} onClick={() => { setMenu(false); onLock(!item.locked); }}><Icon name={item.locked ? 'lock' : 'lock-open'} size={16} /></button>
        {!item.locked && <button class="ico more" aria-label="Widget menüsü" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="dots" size={17} /></button>}
      </header>
      {menu && <CardMenu size={sizeOfItem(item)} onFit={onFit} onSize={onSize} color={item.color} tint={item.tint} onPaint={onPaint} onFirst={onFirst} onLast={onLast} onDelete={onDelete} onClose={() => setMenu(false)} />}
      <div class="w-body"><div class="w-scroll">{children}</div></div>
    </article>
  );
}

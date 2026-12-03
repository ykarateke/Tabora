import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { dragging, endDrag, inSecondHalf } from '../../src/dnd';
import { SIZE_SPAN } from '../../src/model';
import type { Item } from '../../src/types';

const COL_MIN = 300;
const GAP = 20;
const ROW = 8;

interface Props {
  items: Item[];
  render: (item: Item) => ComponentChildren;
  onMoveItem: (id: string, beforeId: string | null) => void;
  footer?: ComponentChildren;
}

// Masonry gibi boşluksuz ızgara: her öğe ölçülüp satır sayısı (span) verilir; boyut S/M/L = 1/2/3 sütun.
export function Grid({ items, render, onMoveItem, footer }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState<Record<string, number>>({});
  const [over, setOver] = useState<{ id: string; after: boolean } | null>(null);

  useEffect(() => {
    const ro = new ResizeObserver(() => setCols(Math.max(1, Math.floor((el.current!.clientWidth + GAP) / (COL_MIN + GAP)))));
    ro.observe(el.current!);
    return () => ro.disconnect();
  }, []);

  const key = items.map((i) => i.id).join(',');
  useEffect(() => {
    const ro = new ResizeObserver((entries) =>
      setRows((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.id!;
          const r = Math.ceil((e.target.getBoundingClientRect().height + GAP) / ROW);
          if (next[id] !== r) { next[id] = r; changed = true; }
        }
        return changed ? next : prev;
      }),
    );
    el.current!.querySelectorAll<HTMLElement>('.cell-in').forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [key]);

  const itemDrag = (e: DragEvent) => dragging()?.t === 'item' && (e.preventDefault(), true);

  return (
    <div
      class="grid"
      ref={el}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      onDragOver={(e) => { itemDrag(e); }}
      onDrop={(e) => {
        const p = dragging();
        if (p?.t !== 'item') return;
        e.preventDefault();
        onMoveItem(p.id, null);
        setOver(null);
        endDrag();
      }}
      onDragLeave={(e) => !el.current?.contains(e.relatedTarget as Node) && setOver(null)}
    >
      {items.map((it, i) => {
        const mark = over?.id === it.id ? (over.after ? ' drop-after' : ' drop-before') : '';
        return (
          <div
            key={it.id}
            class={`cell${mark}`}
            style={{ gridColumn: `span ${Math.min(SIZE_SPAN[it.size], cols)}`, gridRowEnd: `span ${rows[it.id] ?? 24}` }}
            onDragOver={(e) => {
              const p = dragging();
              if (p?.t !== 'item' || p.id === it.id || !itemDrag(e)) return;
              e.stopPropagation();
              setOver({ id: it.id, after: inSecondHalf(e, e.currentTarget as HTMLElement) });
            }}
            onDrop={(e) => {
              const p = dragging();
              if (p?.t !== 'item') return;
              e.preventDefault();
              e.stopPropagation();
              const after = inSecondHalf(e, e.currentTarget as HTMLElement);
              onMoveItem(p.id, after ? items[i + 1]?.id ?? null : it.id);
              setOver(null);
              endDrag();
            }}
          >
            <div class="cell-in" data-id={it.id}>{render(it)}</div>
          </div>
        );
      })}
      {footer && <div class="cell cell-footer" style={{ gridRowEnd: `span ${rows.footer ?? 10}` }}><div class="cell-in" data-id="footer">{footer}</div></div>}
    </div>
  );
}

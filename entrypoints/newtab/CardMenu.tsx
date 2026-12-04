import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { SWATCHES } from '../../src/cardstyle';
import { DEFAULT_TYPE, TYPE_RANGE, type TypeStyle } from '../../src/typestyle';
import { gapLabel, linkSizeLabel, weightLabel } from '../../src/labels';
import type { Size, Tint } from '../../src/types';

interface Props {
  size?: Size;
  onSize: (s: Size) => void;
  onFit?: () => void;
  linkCount?: number;
  onOpenAll?: () => void;
  maxShown?: number;
  onMaxShown?: (n: number | undefined) => void;
  onFirst: () => void;
  onLast: () => void;
  onDelete: () => void;
  onClose: () => void;
  onRename?: () => void;
  view?: 'list' | 'tiles';
  onView?: (v: 'list' | 'tiles') => void;
  color?: string;
  tint?: Tint;
  onPaint?: (color: string | undefined, tint: Tint | undefined) => void;
  type?: Partial<TypeStyle>;
  globalType?: TypeStyle;
  onType?: (t: Partial<TypeStyle> | undefined) => void;
  children?: ComponentChildren;
}

const SIZES: [Size, string][] = [['S', 'Küçük'], ['M', 'Orta'], ['L', 'Büyük']];

// Grup ve widget kartlarının ortak kart menüsü.
export function CardMenu({ size, onSize, onFit, linkCount, onOpenAll, maxShown, onMaxShown, onFirst, onLast, onDelete, onClose, onRename, view, onView, color, tint, onPaint, type, globalType, onType, children }: Props) {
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
  // Menü her zaman pencerenin içinde kalsın: yatayda ve dikeyde kaydırılır; çok uzunsa kendi içinde kaydırılır (CSS max-height).
  useLayoutEffect(() => {
    const el = box.current!;
    const r = el.getBoundingClientRect();
    const dx = r.left < 8 ? 8 - r.left : r.right > innerWidth - 8 ? innerWidth - 8 - r.right : 0;
    let dy = r.bottom > innerHeight - 8 ? innerHeight - 8 - r.bottom : 0;
    if (r.top + dy < 8) dy = 8 - r.top;
    if (dx || dy) el.style.transform = `translate(${dx}px, ${dy}px)`;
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
      {onOpenAll && <button role="menuitem" disabled={!linkCount} onClick={run(onOpenAll)}>Tüm linkleri aç{linkCount ? ` (${linkCount})` : ''}</button>}
      {onMaxShown && (
        <div class="row-seg" role="group" aria-label="Gösterilen link sayısı">
          <span>Gösterilen link</span>
          <div class="seg">
            <button aria-label="Azalt" onClick={() => onMaxShown(maxShown === undefined ? Math.max(1, (linkCount ?? 5) - 1) : maxShown <= 1 ? undefined : maxShown - 1)}>−</button>
            <span class="seg-val" aria-live="polite">{maxShown ?? 'Hepsi'}</span>
            <button aria-label="Artır" onClick={() => onMaxShown(maxShown === undefined ? undefined : maxShown + 1 > (linkCount ?? 0) ? undefined : maxShown + 1)}>+</button>
          </div>
        </div>
      )}
      {onFit && <button role="menuitem" onClick={run(onFit)}>Yüksekliği sığdır</button>}
      {onPaint && (
        <div class="row-color" role="group" aria-label="Kart rengi">
          <span>Renk</span>
          <div class="swatches">
            <button class={!color ? 'swatch theme on' : 'swatch theme'} aria-label="Genel renk" aria-pressed={!color} title="Genel" onClick={() => onPaint(undefined, undefined)} />
            {SWATCHES.map((s) => (
              <button class={color === s.color ? 'swatch on' : 'swatch'} style={{ background: s.color }} aria-label={s.name} aria-pressed={color === s.color} title={s.name} onClick={() => onPaint(s.color, tint ?? 'fill')} />
            ))}
            <input type="color" aria-label="Özel renk seç" value={color ?? '#ffffff'} onInput={(e) => onPaint((e.currentTarget as HTMLInputElement).value, tint ?? 'fill')} />
          </div>
          {color && (
            <div class="seg" role="group" aria-label="Renk görünümü">
              {([['fill', 'Zemin'], ['stripe', 'Şerit'], ['both', 'İkisi']] as [Tint, string][]).map(([t, name]) => (
                <button class={(tint ?? 'fill') === t ? 'on' : ''} aria-pressed={(tint ?? 'fill') === t} onClick={() => onPaint(color, t)}>{name}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {onType && (
        <div class="row-type" role="group" aria-label="Kart yazısı">
          <span>Bu kartın yazısı</span>
          {([['titleWeight', 'Başlık', 100, weightLabel], ['linkWeight', 'Link', 100, weightLabel], ['linkSize', 'Boyut', 1, linkSizeLabel], ['gap', 'Aralık', 1, gapLabel]] as [keyof TypeStyle, string, number, (n: number) => string][]).map(([k, name, step, word]) => {
            const val = type?.[k] ?? (globalType ?? DEFAULT_TYPE)[k];
            return (
              <label title={String(val)}>
                <span>{name}</span>
                <input type="range" min={TYPE_RANGE[k][0]} max={TYPE_RANGE[k][1]} step={step} value={val} aria-label={`${name} yazısı`} aria-valuetext={word(val)} onInput={(e) => onType({ ...type, [k]: Number((e.currentTarget as HTMLInputElement).value) })} />
                <b>{word(val)}</b>
              </label>
            );
          })}
          {type && Object.keys(type).length > 0 && <button onClick={() => onType(undefined)}>Genel ayara dön</button>}
        </div>
      )}
      {children}
      <button role="menuitem" onClick={run(onFirst)}>Başa al</button>
      <button role="menuitem" onClick={run(onLast)}>Sona al</button>
      <button role="menuitem" class="danger" onClick={run(onDelete)}>Sil</button>
    </div>
  );
}

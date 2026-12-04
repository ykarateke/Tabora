import { useEffect, useRef, useState } from 'preact/hooks';
import { dragging, endDrag, inSecondHalf, startDrag } from '../../src/dnd';
import type { GroupItem, Link, Size } from '../../src/types';
import { cardVars } from '../../src/cardstyle';
import { typeVars, type TypeStyle } from '../../src/typestyle';
import { sizeOfItem } from '../../src/grid';
import { CardMenu } from './CardMenu';
import { Favicon } from './Favicon';
import { Icon } from './Icon';
import { LinkForm } from './LinkForm';

interface Props {
  group: GroupItem;
  globalType: TypeStyle;
  autoEdit: boolean;
  onChange: (patch: Partial<GroupItem>, undoLabel?: string) => void;
  onDelete: () => void;
  onMoveLink: (linkId: string, toGroupId: string, beforeId: string | null) => void;
  onNudgeLink: (linkId: string, dir: -1 | 1) => void;
  onNudgeItem: (axis: 'x' | 'y', dir: -1 | 1) => void;
  onFirst: () => void;
  onLast: () => void;
  onSize: (s: Size) => void;
  onRemoveLink: (link: Link) => void;
  onFit?: () => void;
}

export function GroupCard({ group, globalType, autoEdit, onChange, onDelete, onMoveLink, onNudgeLink, onNudgeItem, onFirst, onLast, onSize, onRemoveLink, onFit }: Props) {
  const card = useRef<HTMLElement>(null);
  const [form, setForm] = useState<'new' | string | null>(null); // 'new' ya da düzenlenen linkin id'si
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(autoEdit);
  const [before, setBefore] = useState<string | null | undefined>(undefined); // undefined = bırakma hedefi yok, null = sona
  const tiles = group.view === 'tiles';
  const locked = !!group.locked;
  const [expanded, setExpanded] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  // Yeni grubun adı alanına odak: kart yerleşip görünür olana kadar bekle (gizliyken odaklanamaz).
  useEffect(() => {
    if (!renaming) return;
    let n = 0, id = 0;
    const tryFocus = () => {
      const el = titleRef.current;
      if (el && getComputedStyle(el).visibility === 'visible') { el.focus(); el.select(); } else if (n++ < 60) id = requestAnimationFrame(tryFocus);
    };
    tryFocus();
    return () => cancelAnimationFrame(id);
  }, [renaming]);
  const limit = group.maxShown && group.links.length > group.maxShown && !expanded ? group.maxShown : group.links.length;
  const hidden = group.links.length - limit;

  const saveLink = (link: Link, again: boolean) => {
    const exists = group.links.some((l) => l.id === link.id);
    onChange({ links: exists ? group.links.map((l) => (l.id === link.id ? link : l)) : [...group.links, link] });
    if (!again) setForm(null);
  };
  const removeLink = (id: string) => {
    const l = group.links.find((x) => x.id === id);
    if (l) onRemoveLink(l);
    setForm(null);
  };

  const linkDrag = (e: DragEvent) => !locked && dragging()?.t === 'link' && (e.preventDefault(), true);
  const beforeFor = (e: DragEvent, i: number) =>
    inSecondHalf(e, e.currentTarget as HTMLElement, tiles ? 'x' : 'y') ? group.links[i + 1]?.id ?? null : group.links[i]!.id;
  const overLink = (e: DragEvent, i: number) => {
    if (!linkDrag(e)) return;
    e.stopPropagation();
    setBefore(beforeFor(e, i));
  };
  const dropLink = (e: DragEvent, target: string | null | undefined) => {
    const p = dragging();
    if (p?.t !== 'link') return;
    e.preventDefault();
    e.stopPropagation();
    onMoveLink(p.id, group.id, target ?? null);
    setBefore(undefined);
    endDrag();
  };

  const headKey = (e: KeyboardEvent) => {
    if (locked || !e.altKey || e.target !== e.currentTarget) return;
    const axis = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 'x' : e.key === 'ArrowUp' || e.key === 'ArrowDown' ? 'y' : null;
    if (!axis) return;
    e.preventDefault();
    onNudgeItem(axis, e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1);
  };
  const linkKey = (e: KeyboardEvent, id: string) => {
    if (locked || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    onNudgeLink(id, e.key === 'ArrowUp' ? -1 : 1);
  };

  // Tüm linkleri yeni sekmelerde aç (çok linkte onay); eklenti dışında window.open'a düşer.
  const openAll = () => {
    const urls = group.links.map((l) => l.url);
    if (urls.length > 10 && !confirm(`${urls.length} link yeni sekmelerde açılacak. Devam edilsin mi?`)) return;
    for (const url of urls) {
      if (typeof browser !== 'undefined' && browser.tabs?.create) void browser.tabs.create({ url, active: false });
      else window.open(url, '_blank', 'noopener');
    }
  };

  const editing = group.links.find((l) => l.id === form);

  return (
    <article
      ref={card}
      class={form || menu ? 'card raised' : 'card'}
      style={{ ...(group.color ? cardVars(group.color, group.tint) : {}), ...(group.type ? typeVars(group.type) : {}) }}
      onDragLeave={(e) => !card.current?.contains(e.relatedTarget as Node) && setBefore(undefined)}
    >
      <header
        draggable={!locked}
        tabIndex={0}
        aria-label={`${group.title} grubu. Alt ve ok tuşlarıyla taşı`}
        onDragStart={(e) => (locked ? e.preventDefault() : startDrag(e, { t: 'item', id: group.id }, card.current ?? undefined))}
        onDragEnd={endDrag}
        onKeyDown={headKey}
      >
        <span class="grip"><Icon name="grip-vertical" size={14} /></span>
        {renaming ? (
          <input
            class="title"
            ref={titleRef}
            value={group.title}
            aria-label="Grup adı"
            onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
            onInput={(e) => onChange({ title: (e.currentTarget as HTMLInputElement).value })}
            onBlur={(e) => { if (!(e.currentTarget as HTMLInputElement).value.trim()) onChange({ title: 'Grup' }); setRenaming(false); }}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && (e.currentTarget as HTMLInputElement).blur()}
          />
        ) : (
          <h2 onDblClick={() => !locked && setRenaming(true)}>{group.title}</h2>
        )}
        {!locked && <button class="ico" aria-label="Link ekle" title="Link ekle" onClick={() => setForm('new')}><Icon name="plus" size={17} /></button>}
        <button class={locked ? 'ico lock on' : 'ico lock'} aria-label={locked ? 'Kilidi aç' : 'Kartı kilitle'} aria-pressed={locked} title={locked ? 'Kilidi aç' : 'Kilitle: yeri ve içeriği değişmesin'} onClick={() => { setForm(null); setMenu(false); onChange({ locked: locked ? undefined : true }); }}><Icon name={locked ? 'lock' : 'lock-open'} size={16} /></button>
        {!locked && <button class="ico more" aria-label="Kart menüsü" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="dots" size={17} /></button>}
      </header>

      {menu && (
        <CardMenu
          size={sizeOfItem(group)}
          linkCount={group.links.length}
          onOpenAll={openAll}
          maxShown={group.maxShown}
          onMaxShown={(n) => onChange({ maxShown: n })}
          onSize={onSize}
          onFit={onFit}
          type={group.type}
          globalType={globalType}
          onType={(type) => onChange({ type })}
          view={group.view}
          onView={(view) => onChange({ view })}
          color={group.color}
          tint={group.tint}
          onPaint={(color, tint) => onChange({ color, tint })}
          onRename={() => setRenaming(true)}
          onFirst={onFirst}
          onLast={onLast}
          onDelete={onDelete}
          onClose={() => setMenu(false)}
        />
      )}

      {form && <LinkForm key={form} initial={editing} onSave={saveLink} onCancel={() => setForm(null)} onDelete={editing ? () => removeLink(editing.id) : undefined} />}

      <ul
        class={tiles ? 'links tiles' : 'links list'}
        onDragOver={(e) => { if (linkDrag(e)) setBefore(null); }}
        onDrop={(e) => dropLink(e, null)}
      >
        {group.links.slice(0, limit).map((l, i) => {
          const mark = before === l.id ? ' drop-before' : before === null && i === group.links.length - 1 ? ' drop-end' : '';
          return (
            <li key={l.id} class={mark.trim()} onDragOver={(e) => overLink(e, i)} onDrop={(e) => dropLink(e, beforeFor(e, i))}>
              <a
                href={l.url}
                title={l.desc ? `${l.title} — ${l.desc}` : l.url}
                draggable={!locked}
                onDragStart={(e) => (locked ? e.preventDefault() : startDrag(e, { t: 'link', id: l.id }))}
                onDragEnd={() => { endDrag(); setBefore(undefined); }}
                onKeyDown={(e) => linkKey(e, l.id)}
              >
                <Favicon url={l.url} title={l.title} icon={l.icon} />
                <span class="txt"><span class="t">{l.title}</span>{!tiles && l.desc && <span class="d">{l.desc}</span>}</span>
              </a>
              {!locked && <span class="tools">
                <button aria-label={`${l.title} linkini düzenle`} onClick={() => setForm(l.id)}><Icon name="pencil" size={14} /></button>
                <button aria-label={`${l.title} linkini sil`} onClick={() => removeLink(l.id)}><Icon name="x" size={14} /></button>
              </span>}
            </li>
          );
        })}
      </ul>
      {group.maxShown && group.links.length > group.maxShown && (
        <button class="more-links" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Daha az göster' : `${hidden} daha…`}</button>
      )}
      {group.links.length === 0 && !form && !locked && <button class="empty-add" onClick={() => setForm('new')}><Icon name="plus" size={14} /> İlk linki ekle</button>}
    </article>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { ENGINES, type EngineId } from '../../src/settings';
import { normalizeUrl } from '../../src/url';
import type { Page } from '../../src/types';
import { Favicon } from './Favicon';

const tr = (s: string) => s.toLocaleLowerCase('tr');
const BADGE: Record<EngineId, string> = { google: 'G', duckduckgo: 'D', brave: 'Br', bing: 'Bi' };

interface Hit { id: string; title: string; url: string; group: string }

// shortcut: basit alt-dize eşleşmesi (bulanık arama değil); Faz 2'de komut paleti (Docs F-22).
function find(pages: Page[], q: string): Hit[] {
  const n = tr(q.trim());
  if (!n) return [];
  const scored: [number, Hit][] = [];
  for (const p of pages)
    for (const g of p.groups)
      for (const l of g.links) {
        const t = tr(l.title);
        const s = t.startsWith(n) ? 0 : t.includes(n) ? 1 : tr(l.url).includes(n) ? 2 : -1;
        if (s >= 0) scored.push([s, { id: l.id, title: l.title, url: l.url, group: g.title }]);
      }
  return scored.sort((a, b) => a[0] - b[0]).slice(0, 6).map((x) => x[1]);
}

interface Props { pages: Page[]; engine: EngineId; onEngine: (e: EngineId) => void }

export function SearchBar({ pages, engine, onEngine }: Props) {
  const hash = location.hash.startsWith('#ara=');
  const [q, setQ] = useState(() => (hash ? decodeURIComponent(location.hash.slice(5)) : ''));
  const [sel, setSel] = useState(-1);
  const [open, setOpen] = useState(hash);
  const [engOpen, setEngOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const hits = find(pages, q);
  const rows = q.trim() ? hits.length + 1 : 0; // son satır: web'de ara
  const showList = open && rows > 0;

  useEffect(() => {
    const slash = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      e.preventDefault();
      input.current?.focus();
    };
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false);
        setEngOpen(false);
      }
    };
    document.addEventListener('keydown', slash);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', slash);
      document.removeEventListener('pointerdown', outside);
    };
  }, []);

  const web = () => {
    const t = q.trim();
    if (!t) return;
    const direct = !/\s/.test(t) && t.includes('.') ? normalizeUrl(t) : null;
    location.href = direct ?? ENGINES[engine].url + encodeURIComponent(t);
  };
  const go = (i: number) => (i >= 0 && i < hits.length ? (location.href = hits[i]!.url) : web());

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    } else if (rows && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      setOpen(true);
      setSel((sel + (e.key === 'ArrowDown' ? 1 : -1) + rows) % rows);
    }
  };

  return (
    <div class="searchbar" ref={box}>
      <form class="pill" onSubmit={(e) => { e.preventDefault(); go(sel); }}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={input}
          value={q}
          placeholder="Ara…"
          autocomplete="off"
          role="combobox"
          aria-label="Ara"
          aria-expanded={showList}
          aria-controls="search-list"
          aria-autocomplete="list"
          aria-activedescendant={showList && sel >= 0 ? `s-${sel}` : undefined}
          onInput={(e) => { setQ((e.currentTarget as HTMLInputElement).value); setSel(-1); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        <button type="button" class="eng" aria-label={`Arama motoru: ${ENGINES[engine].name}`} aria-haspopup="menu" aria-expanded={engOpen} onClick={() => setEngOpen(!engOpen)}>
          {BADGE[engine]}
        </button>
      </form>

      {engOpen && (
        <ul class="pop eng-list" role="menu">
          {(Object.keys(ENGINES) as EngineId[]).map((id) => (
            <li role="none">
              <button role="menuitemradio" aria-checked={id === engine} onClick={() => { onEngine(id); setEngOpen(false); input.current?.focus(); }}>
                {ENGINES[id].name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {showList && (
        <ul class="pop results" id="search-list" role="listbox">
          {hits.map((h, i) => (
            <li id={`s-${i}`} role="option" aria-selected={sel === i} class={sel === i ? 'on' : ''} onMouseEnter={() => setSel(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => go(i)}>
              <Favicon url={h.url} title={h.title} />
              <span class="t">{h.title}</span>
              <small>{h.group}</small>
            </li>
          ))}
          <li id={`s-${hits.length}`} role="option" aria-selected={sel === hits.length} class={sel === hits.length ? 'on web' : 'web'} onMouseEnter={() => setSel(hits.length)} onMouseDown={(e) => e.preventDefault()} onClick={web}>
            <span class="t">{ENGINES[engine].name}'da ara: <b>{q.trim()}</b></span>
          </li>
        </ul>
      )}
    </div>
  );
}

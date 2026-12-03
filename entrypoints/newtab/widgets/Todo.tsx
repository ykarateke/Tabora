import { useState } from 'preact/hooks';
import { Icon } from '../Icon';
import type { TodoConfig } from '../../../src/widgets';
import type { WidgetProps } from './registry';

export default function Todo({ config, onConfig }: WidgetProps) {
  const c = config as TodoConfig;
  const [text, setText] = useState('');
  const shown = c.hideDone ? c.items.filter((x) => !x.done) : c.items;
  const done = c.items.filter((x) => x.done).length;

  return (
    <div class="w-todo">
      <form onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t) onConfig({ ...c, items: [...c.items, { id: crypto.randomUUID(), text: t.slice(0, 300), done: false }] }); setText(''); }}>
        <input class="fi" value={text} placeholder="Yeni görev, Enter" onInput={(e) => setText((e.currentTarget as HTMLInputElement).value)} />
      </form>
      <ul>
        {shown.map((x) => (
          <li class={x.done ? 'done' : ''}>
            <label>
              <input type="checkbox" checked={x.done} onChange={() => onConfig({ ...c, items: c.items.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) })} />
              <span>{x.text}</span>
            </label>
            <button class="x" aria-label="Görevi sil" onClick={() => onConfig({ ...c, items: c.items.filter((y) => y.id !== x.id) })}><Icon name="x" size={14} /></button>
          </li>
        ))}
      </ul>
      {c.items.length === 0 && <p class="w-empty">Henüz görev yok.</p>}
      {done > 0 && (
        <div class="w-foot">
          <span>{done}/{c.items.length} tamam</span>
          <button class="link-btn" onClick={() => onConfig({ ...c, hideDone: !c.hideDone })}>{c.hideDone ? 'Tamamlananları göster' : 'Tamamlananları gizle'}</button>
          <button class="link-btn" onClick={() => onConfig({ ...c, items: c.items.filter((x) => !x.done) })}>Temizle</button>
        </div>
      )}
    </div>
  );
}

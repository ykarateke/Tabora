import { useEffect, useRef, useState } from 'preact/hooks';
import type { NotesConfig } from '../../../src/widgets';
import type { WidgetProps } from './registry';

// shortcut: düz metin (Markdown sanitize gerektirir, Docs/06 sonraya bırakıldı).
export default function Notes({ config, onConfig }: WidgetProps) {
  const c = config as NotesConfig;
  const [text, setText] = useState(c.text);
  const timer = useRef(0);
  const latest = useRef(text);
  latest.current = text;

  const flush = () => { clearTimeout(timer.current); if (latest.current !== c.text) onConfig({ ...c, text: latest.current }); };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <textarea
      class="w-notes"
      value={text}
      maxLength={20000}
      placeholder="Bir şeyler yaz…"
      aria-label="Not"
      onInput={(e) => {
        const v = (e.currentTarget as HTMLTextAreaElement).value;
        setText(v);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => onConfig({ ...c, text: v }), 500);
      }}
      onBlur={flush}
    />
  );
}

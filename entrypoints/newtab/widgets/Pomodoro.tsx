import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../Icon';
import type { PomodoroConfig } from '../../../src/widgets';
import type { WidgetProps } from './registry';

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// Durum bitiş zamanı olarak saklanır: yenileme ve arka plandaki sekme sayacı bozmaz.
export default function Pomodoro({ config, onConfig }: WidgetProps) {
  const c = config as PomodoroConfig;
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState(false);
  const full = (c.mode === 'work' ? c.work : c.brk) * 60_000;
  const left = c.endsAt ? Math.max(0, c.endsAt - now) : c.left ?? full;
  const running = c.endsAt !== null;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || left > 0) return;
    // Süre doldu: moda geç, başlık kısa süre uyarsın.
    onConfig({ ...c, mode: c.mode === 'work' ? 'break' : 'work', endsAt: null, left: null });
    const old = document.title;
    document.title = 'Süre doldu';
    setTimeout(() => (document.title = old), 10_000);
  }, [running, left]);

  const start = () => { setNow(Date.now()); onConfig({ ...c, endsAt: Date.now() + left, left: null }); };
  const pause = () => onConfig({ ...c, endsAt: null, left });
  const reset = () => onConfig({ ...c, endsAt: null, left: null });
  const setMode = (mode: 'work' | 'break') => onConfig({ ...c, mode, endsAt: null, left: null });
  const num = (k: 'work' | 'brk', v: string) => onConfig({ ...c, [k]: Math.min(k === 'work' ? 180 : 60, Math.max(1, Number(v) || 1)), endsAt: null, left: null });

  return (
    <div class="w-pomo">
      <button class="w-gear" aria-label="Pomodoro ayarları" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="settings" size={15} /></button>
      <div class="seg" role="group" aria-label="Mod">
        <button class={c.mode === 'work' ? 'on' : ''} aria-pressed={c.mode === 'work'} onClick={() => setMode('work')}>Odak</button>
        <button class={c.mode === 'break' ? 'on' : ''} aria-pressed={c.mode === 'break'} onClick={() => setMode('break')}>Mola</button>
      </div>
      <div class="big" role="timer" aria-live="off">{mmss(left)}</div>
      <div class="btns">
        <button onClick={running ? pause : start}>{running ? 'Duraklat' : 'Başlat'}</button>
        <button onClick={reset}>Sıfırla</button>
      </div>
      {open && (
        <div class="w-set">
          <label>Odak (dk) <input class="fi n" type="number" min="1" max="180" value={c.work} onChange={(e) => num('work', (e.currentTarget as HTMLInputElement).value)} /></label>
          <label>Mola (dk) <input class="fi n" type="number" min="1" max="60" value={c.brk} onChange={(e) => num('brk', (e.currentTarget as HTMLInputElement).value)} /></label>
        </div>
      )}
    </div>
  );
}

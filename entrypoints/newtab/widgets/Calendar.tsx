import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../Icon';
import { useRegion } from '../useRegion';

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export default function Calendar() {
  const { weekStart, locale } = useRegion();
  const [today, setToday] = useState(() => new Date());
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  // Gece yarısını geçince "bugün" vurgusu güncellensin.
  useEffect(() => {
    const id = setInterval(() => setToday(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const lead = (view.getDay() - weekStart + 7) % 7;
  const first = new Date(view.getFullYear(), view.getMonth(), 1 - lead);
  const days = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const head = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + weekStart + i).toLocaleDateString(locale, { weekday: 'short' }));
  const move = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  const title = view.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const rows = days.slice(35).some((d) => d.getMonth() === view.getMonth()) ? 6 : 5;

  return (
    <div class="w-cal">
      <div class="cal-head">
        <button class="cal-title" onClick={() => setView(new Date(today.getFullYear(), today.getMonth(), 1))} title="Bugüne dön">{title}</button>
        <button class="cal-nav" aria-label="Önceki ay" onClick={() => move(-1)}><Icon name="chevron-left" size={16} /></button>
        <button class="cal-nav" aria-label="Sonraki ay" onClick={() => move(1)}><Icon name="chevron-right" size={16} /></button>
      </div>
      <div class="cal-grid" role="grid" aria-label={title}>
        {head.map((h) => <span class="cal-dow" role="columnheader">{h}</span>)}
        {days.slice(0, rows * 7).map((d) => (
          <span role="gridcell" class={`cal-day${d.getMonth() !== view.getMonth() ? ' out' : ''}${sameDay(d, today) ? ' today' : ''}`} aria-current={sameDay(d, today) ? 'date' : undefined}>{d.getDate()}</span>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../Icon';
import type { CountdownConfig } from '../../../src/widgets';
import { formatDate } from '../../../src/region';
import { useRegion } from '../useRegion';
import type { WidgetProps } from './registry';

export default function Countdown({ config, onConfig }: WidgetProps) {
  const c = config as CountdownConfig;
  const reg = useRegion();
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState(!c.target);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const target = c.target ? new Date(c.target.includes('T') ? c.target : `${c.target}T00:00`).getTime() : NaN;
  const diff = target - now;
  const d = Math.floor(diff / 86_400_000), h = Math.floor((diff % 86_400_000) / 3_600_000), m = Math.floor((diff % 3_600_000) / 60_000);

  return (
    <div class="w-count">
      <button class="w-gear" aria-label="Sayaç ayarları" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="settings" size={15} /></button>
      {c.name && <div class="sub">{c.name}</div>}
      {!Number.isNaN(target) && <div class="sub">{formatDate(new Date(target), reg.order)}</div>}
      {Number.isNaN(target) ? (
        <p class="w-empty">Bir hedef tarih seç.</p>
      ) : diff <= 0 ? (
        <div class="big done"><Icon name="confetti" size={30} /> Bitti</div>
      ) : (
        <div class="big">{d > 0 ? `${d} gün ` : ''}{h} sa {m} dk</div>
      )}
      {open && (
        <div class="w-set">
          <input class="fi" value={c.name} maxLength={80} placeholder="Ad (ör. Tatil)" onInput={(e) => onConfig({ ...c, name: (e.currentTarget as HTMLInputElement).value })} />
          <input class="fi" type="datetime-local" value={c.target} onChange={(e) => onConfig({ ...c, target: (e.currentTarget as HTMLInputElement).value })} />
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../Icon';
import type { ClockConfig } from '../../../src/widgets';
import { formatLongDate } from '../../../src/region';
import { useRegion } from '../useRegion';
import type { WidgetProps } from './registry';

const label = (z: string) => z.split('/').pop()!.replace(/_/g, ' ');

export default function Clock({ config, onConfig }: WidgetProps) {
  const c = config as ClockConfig;
  const reg = useRegion();
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [zone, setZone] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), c.seconds ? 1000 : 5000);
    return () => clearInterval(id);
  }, [c.seconds]);

  const fmt = (tz?: string) => new Intl.DateTimeFormat(reg.locale, { hour: '2-digit', minute: '2-digit', second: c.seconds ? '2-digit' : undefined, hour12: reg.hour12, timeZone: tz }).format(now);
  const addZone = () => {
    const z = zone.trim();
    if (z && !c.zones.includes(z)) onConfig({ ...c, zones: [...c.zones, z] });
    setZone('');
  };
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

  return (
    <div class="w-clock">
      <button class="w-gear" aria-label="Saat ayarları" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="settings" size={15} /></button>
      <div class="big">{fmt()}</div>
      <div class="sub">{formatLongDate(now, reg.order, reg.locale)}</div>
      {c.zones.length > 0 && (
        <ul class="zones">
          {c.zones.map((z) => <li><span>{label(z)}</span><b>{fmt(z)}</b></li>)}
        </ul>
      )}
      {open && (
        <div class="w-set">
          <label><input type="checkbox" checked={c.seconds} onChange={(e) => onConfig({ ...c, seconds: (e.currentTarget as HTMLInputElement).checked })} /> Saniye</label>
          <form onSubmit={(e) => { e.preventDefault(); addZone(); }}>
            <input class="fi" list="tz-list" value={zone} placeholder="Saat dilimi ekle (ör. Europe/London)" onInput={(e) => setZone((e.currentTarget as HTMLInputElement).value)} />
            <datalist id="tz-list">{zones.map((z) => <option value={z} />)}</datalist>
          </form>
          {c.zones.map((z) => <button class="chip" onClick={() => onConfig({ ...c, zones: c.zones.filter((x) => x !== z) })}>{label(z)} <Icon name="x" size={12} /></button>)}
        </div>
      )}
    </div>
  );
}

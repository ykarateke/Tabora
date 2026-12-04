import { useEffect, useState } from 'preact/hooks';
import type { IconName } from '../../../src/icons';
import { Icon } from '../Icon';
import type { WeatherCache, WeatherConfig } from '../../../src/widgets';
import { tempLabel } from '../../../src/region';
import { useRegion } from '../useRegion';
import type { WidgetProps } from './registry';

const TTL = 30 * 60_000;

// WMO hava kodundan simge ve kısa ad. Az bulutlu: güneş + bulut birleşimi (pakette tek ikon yok).
type Wx = { icon: IconName | 'partly'; label: string };
function wmo(code: number): Wx {
  if (code === 0) return { icon: 'sun', label: 'Açık' };
  if (code <= 2) return { icon: 'partly', label: 'Az bulutlu' };
  if (code === 3) return { icon: 'cloud', label: 'Bulutlu' };
  if (code === 45 || code === 48) return { icon: 'cloud-fog', label: 'Sisli' };
  if (code >= 51 && code <= 67) return { icon: 'cloud-rain', label: code <= 57 ? 'Çise' : 'Yağmurlu' };
  if (code >= 71 && code <= 77) return { icon: 'snowflake', label: 'Karlı' };
  if (code >= 80 && code <= 82) return { icon: 'cloud-rain', label: 'Sağanak' };
  if (code >= 85 && code <= 86) return { icon: 'snowflake', label: 'Kar sağanağı' };
  return { icon: 'cloud-storm', label: 'Fırtına' };
}
function WxIcon({ code, size }: { code: number; size: number }) {
  const w = wmo(code);
  if (w.icon !== 'partly') return <Icon name={w.icon} size={size} />;
  return (
    <span class="wx-partly" style={{ width: `${size}px`, height: `${size}px` }}>
      <Icon name="sun" size={Math.round(size * 0.72)} />
      <Icon name="cloud" size={Math.round(size * 0.78)} class="wx-cloud" />
    </span>
  );
}

interface Place { name: string; admin1?: string; country?: string; latitude: number; longitude: number }

export default function Weather({ config, onConfig }: WeatherConfigProps) {
  const c = config as WeatherConfig;
  const reg = useRegion();
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [changing, setChanging] = useState(false);
  const stale = !!c.cache && Date.now() - c.cache.t > TTL;

  // Hava yalnızca şehir seçildiyse ve önbellek eskiyse çekilir; hata olursa son veri kalır.
  useEffect(() => {
    if (!c.ack || c.lat === null || c.lon === null) return;
    if (c.cache && Date.now() - c.cache.t <= TTL) return;
    let dead = false;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=auto`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http'))))
      .then((j) => {
        if (dead) return;
        const cache: WeatherCache = {
          t: Date.now(), temp: j.current.temperature_2m, code: j.current.weather_code, wind: j.current.wind_speed_10m,
          days: j.daily.time.map((d: string, i: number) => ({ d, min: j.daily.temperature_2m_min[i], max: j.daily.temperature_2m_max[i], code: j.daily.weather_code[i] })),
        };
        setError('');
        onConfig({ ...c, cache });
      })
      .catch(() => !dead && setError('Güncellenemedi'));
    return () => { dead = true; };
  }, [c.ack, c.lat, c.lon]);

  const search = async () => {
    if (q.trim().length < 2) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=5&language=tr`);
      const j = await r.json();
      setFound(j.results ?? []);
      if (!j.results?.length) setError('Şehir bulunamadı');
    } catch {
      setError('Arama yapılamadı. İnternet bağlantını kontrol et.');
    }
    setBusy(false);
  };

  if (!c.ack) {
    return (
      <div class="w-weather">
        <p class="w-empty">Hava durumu için şehrin adı <b>open-meteo.com</b>'a gönderilir. Başka veri gönderilmez, konum izni istenmez.</p>
        <button class="primary" onClick={() => onConfig({ ...c, ack: true })}>Anladım, şehir seç</button>
      </div>
    );
  }

  const picking = c.lat === null || changing;
  if (picking) {
    return (
      <div class="w-weather">
        <form onSubmit={(e) => { e.preventDefault(); void search(); }}>
          <input class="fi" autofocus value={q} placeholder="Şehir ara (ör. İstanbul)" onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)} />
        </form>
        {busy && <p class="w-empty">Aranıyor…</p>}
        {error && <p class="err">{error}</p>}
        <ul class="results-list">
          {found.map((p) => (
            <li>
              <button onClick={() => { onConfig({ ...c, city: p.name, lat: p.latitude, lon: p.longitude, cache: null }); setChanging(false); setFound([]); setQ(''); }}>
                {p.name}<small>{[p.admin1, p.country].filter(Boolean).join(', ')}</small>
              </button>
            </li>
          ))}
        </ul>
        {c.lat !== null && <button class="link-btn" onClick={() => setChanging(false)}>Vazgeç</button>}
      </div>
    );
  }

  const w = c.cache;
  return (
    <div class="w-weather">
      <button class="w-gear" aria-label="Şehri değiştir" onClick={() => setChanging(true)}><Icon name="settings" size={15} /></button>
      <div class="sub">{c.city}</div>
      {w ? (
        <>
          <div class="now"><span class="ic"><WxIcon code={w.code} size={44} /></span><span class="big">{tempLabel(w.temp, reg.unit)}</span></div>
          <div class="sub">{wmo(w.code).label} · rüzgâr {Math.round(w.wind)} km/sa</div>
          <ul class="days">
            {w.days.map((d) => (
              <li><span>{new Date(d.d + 'T12:00').toLocaleDateString(reg.locale, { weekday: 'short' })}</span><span><WxIcon code={d.code} size={20} /></span><b>{tempLabel(d.max, reg.unit)}</b><small>{tempLabel(d.min, reg.unit)}</small></li>
            ))}
          </ul>
          {(stale || error) && <p class="stale">Güncel değil{error ? ` (${error})` : ''}</p>}
        </>
      ) : (
        <p class="w-empty">{error || 'Yükleniyor…'}</p>
      )}
    </div>
  );
}
type WeatherConfigProps = WidgetProps;

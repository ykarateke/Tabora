// ?saat=18.5 ile herhangi bir saati önizle (geliştirme kolaylığı).
const params = new URLSearchParams(location.search);
const forced = Number(params.get('saat'));
const hasForced = params.has('saat') && Number.isFinite(forced);

export function currentHour(): number {
  if (hasForced) return forced;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

export const isDay = (h: number) => h >= 6.5 && h < 17.5;

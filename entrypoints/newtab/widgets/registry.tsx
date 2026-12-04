import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { WidgetType } from '../../../src/types';

export interface WidgetProps { config: any; onConfig: (c: unknown) => void }

// Her widget kendi parçasında (dinamik import): kullanılmayan widget ana paketi şişirmez.
const loaders: Record<WidgetType, () => Promise<{ default: ComponentType<WidgetProps> }>> = {
  clock: () => import('./Clock'),
  todo: () => import('./Todo'),
  notes: () => import('./Notes'),
  pomodoro: () => import('./Pomodoro'),
  countdown: () => import('./Countdown'),
  weather: () => import('./Weather'),
  calendar: () => import('./Calendar'),
  search: () => import('./Search'),
};

// Yüklenmiş bileşenler: ön yüklenen widget ilk çizimde yer tutucusuz gelir, kart tek seferde doğru boyda yerleşir.
const loaded: Partial<Record<WidgetType, ComponentType<WidgetProps>>> = {};
const load = (type: WidgetType) => loaders[type]().then((m) => (loaded[type] = m.default));
export const preloadWidgets = () => { for (const t of Object.keys(loaders) as WidgetType[]) if (!loaded[t]) void load(t).catch(() => {}); };

export function WidgetBody({ type, config, onConfig }: { type: WidgetType } & WidgetProps) {
  const [C, setC] = useState<ComponentType<WidgetProps> | null>(() => loaded[type] ?? null);
  useEffect(() => {
    if (loaded[type]) { setC(() => loaded[type]!); return; }
    let dead = false;
    load(type).then((c) => !dead && setC(() => c)).catch(() => {});
    return () => { dead = true; };
  }, [type]);
  return C ? <C config={config} onConfig={onConfig} /> : <div class="w-loading" aria-busy="true" />;
}

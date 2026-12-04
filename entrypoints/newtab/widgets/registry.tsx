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

export function WidgetBody({ type, config, onConfig }: { type: WidgetType } & WidgetProps) {
  const [C, setC] = useState<ComponentType<WidgetProps> | null>(null);
  useEffect(() => {
    let dead = false;
    loaders[type]().then((m) => !dead && setC(() => m.default)).catch(() => {});
    return () => { dead = true; };
  }, [type]);
  return C ? <C config={config} onConfig={onConfig} /> : <div class="w-loading" aria-busy="true" />;
}

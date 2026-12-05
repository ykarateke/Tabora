import type { ComponentType } from 'preact';
import type { WidgetType } from '../../../src/types';
import Calendar from './Calendar';
import Clock from './Clock';
import Countdown from './Countdown';
import Notes from './Notes';
import Pomodoro from './Pomodoro';
import Search from './Search';
import Todo from './Todo';
import Weather from './Weather';

export interface WidgetProps { config: any; onConfig: (c: unknown) => void }

// Hepsi birlikte ≈ 14 KB: ayrı parçalara bölmek her yeni sekmede yer tutucu + ikinci çizim demekti (≈ 290 ms gecikme ölçüldü).
const COMPONENTS: Record<WidgetType, ComponentType<WidgetProps>> = {
  clock: Clock, todo: Todo, notes: Notes, pomodoro: Pomodoro, countdown: Countdown, weather: Weather, calendar: Calendar, search: Search,
};

export function WidgetBody({ type, config, onConfig }: { type: WidgetType } & WidgetProps) {
  const C = COMPONENTS[type];
  return <C config={config} onConfig={onConfig} />;
}

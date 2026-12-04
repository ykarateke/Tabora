import { Icon } from '../Icon';
import { ENGINES, type EngineId } from '../../../src/engines';
import type { SearchConfig } from '../../../src/widgets';
import type { WidgetProps } from './registry';

// Seçtiğin motorla arama kutusu; ana arama çubuğundan bağımsız motor seçilebilir.
export default function Search({ config, onConfig }: WidgetProps) {
  const c = config as SearchConfig;
  const go = (e: Event) => {
    e.preventDefault();
    const q = ((e.currentTarget as HTMLFormElement).elements.namedItem('q') as HTMLInputElement).value.trim();
    if (q) location.href = ENGINES[c.engine].url + encodeURIComponent(q);
  };
  return (
    <form class="w-search" onSubmit={go} role="search">
      <div class="pill w-pill">
        <Icon name="search" size={16} />
        <input name="q" type="text" placeholder={`${ENGINES[c.engine].name}'da ara…`} aria-label="Ara" autocomplete="off" />
      </div>
      <div class="seg wrap" role="group" aria-label="Arama motoru">
        {(Object.keys(ENGINES) as EngineId[]).map((id) => (
          <button type="button" class={c.engine === id ? 'on' : ''} aria-pressed={c.engine === id} title={ENGINES[id].name} onClick={() => onConfig({ ...c, engine: id })}><Icon name={ENGINES[id].icon} size={15} /></button>
        ))}
      </div>
    </form>
  );
}

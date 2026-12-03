import { useState } from 'preact/hooks';
import { pages } from '../../src/seed';

const SEARCH_URL = 'https://www.google.com/search?q=';

export function App() {
  const [active, setActive] = useState(pages[0]?.id);
  const page = pages.find((p) => p.id === active);

  const search = (e: Event) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget as HTMLFormElement).get('q') ?? '').trim();
    if (q) location.href = SEARCH_URL + encodeURIComponent(q);
  };

  return (
    <main>
      <nav class="tabs">
        {pages.map((p) => (
          <button class={p.id === active ? 'on' : ''} onClick={() => setActive(p.id)}>
            {p.name}
          </button>
        ))}
      </nav>
      <form class="search" onSubmit={search}>
        <input name="q" placeholder="Ara…" autocomplete="off" />
      </form>
      <section class="groups">
        {page?.groups.map((g) => (
          <article class="card">
            <h2>{g.title}</h2>
            <ul>
              {g.links.map((l) => (
                <li><a href={l.url}>{l.title}</a></li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </main>
  );
}

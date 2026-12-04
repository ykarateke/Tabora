import { useEffect, useState } from 'preact/hooks';
import { loadPages, savePages } from '../../src/store';
import { isSavable, quickSave } from '../../src/quicksave';
import type { GroupItem, Page } from '../../src/types';

const NEW = '__new__';
const INBOX = '__inbox__';

export function Popup() {
  const [pages, setPages] = useState<Page[] | null>(null);
  const [tab, setTab] = useState<{ title: string; url: string }>({ title: '', url: '' });
  const [pageId, setPageId] = useState('');
  const [group, setGroup] = useState(INBOX);
  const [newName, setNewName] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    void loadPages().then((p) => { setPages(p); setPageId(p[0]!.id); });
    void (async () => {
      try {
        // activeTab izni popup açılınca verilir: yalnızca açık sekmenin adı ve adresi okunur.
        const [t] = await browser.tabs.query({ active: true, currentWindow: true });
        setTab({ title: t?.title ?? '', url: t?.url ?? '' });
      } catch { /* eklenti dışında sekme bilgisi yok */ }
    })();
  }, []);

  if (!pages) return <main class="qs" />;
  const page = pages.find((p) => p.id === pageId) ?? pages[0]!;
  const groups = page.items.filter((i): i is GroupItem => i.kind === 'group');
  const savable = isSavable(tab.url);

  const save = async (e: Event) => {
    e.preventDefault();
    const fresh = await loadPages(); // newtab açıkken yapılmış değişikliklerin üstüne yazma
    const res = quickSave(fresh, { pageId, groupId: group !== NEW && group !== INBOX ? group : undefined, newGroup: group === NEW ? newName : undefined }, tab);
    if ('error' in res) return setMsg({ text: res.error, ok: false });
    await savePages(res.pages);
    setPages(res.pages);
    setMsg({ text: `"${res.groupTitle}" grubuna eklendi.`, ok: true });
    setTimeout(() => window.close(), 900);
  };

  return (
    <main class="qs">
      <h1>Sekmeyi kaydet</h1>
      <form onSubmit={save}>
        <label>Başlık
          <input value={tab.title} maxLength={120} onInput={(e) => setTab({ ...tab, title: (e.currentTarget as HTMLInputElement).value })} />
        </label>
        <p class="url" title={tab.url}>{tab.url || '—'}</p>
        <label>Sayfa
          <select value={pageId} onChange={(e) => { setPageId((e.currentTarget as HTMLSelectElement).value); setGroup(INBOX); }}>
            {pages.map((p) => <option value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label>Grup
          <select value={group} onChange={(e) => setGroup((e.currentTarget as HTMLSelectElement).value)}>
            <option value={INBOX}>Gelenler (otomatik)</option>
            {groups.map((g) => <option value={g.id}>{g.title}</option>)}
            <option value={NEW}>Yeni grup…</option>
          </select>
        </label>
        {group === NEW && (
          <label>Yeni grup adı
            <input value={newName} maxLength={80} autofocus onInput={(e) => setNewName((e.currentTarget as HTMLInputElement).value)} />
          </label>
        )}
        <button class="primary" type="submit" disabled={!savable || (group === NEW && !newName.trim())}>Ekle</button>
        {!savable && tab.url && <p class="err" role="status">Bu sekme kaydedilemez (yalnızca http/https).</p>}
        {msg && <p class={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}
      </form>
    </main>
  );
}

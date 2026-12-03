import { useEffect, useRef, useState } from 'preact/hooks';
import { processIcon } from '../../src/icon';
import { uid } from '../../src/model';
import { normalizeUrl } from '../../src/url';
import type { Link } from '../../src/types';
import { Favicon } from './Favicon';
import { Icon } from './Icon';
import { IconPicker } from './IconPicker';

interface Props {
  initial?: Link;
  onSave: (link: Link, again: boolean) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

type Kind = 'auto' | 'icon' | 'image';
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');

// Kartın yanında açılan link formu: URL, ad, açıklama, ikon. Enter kaydeder, Ctrl/Cmd+Enter kaydedip yenisini açar.
export function LinkForm({ initial, onSave, onCancel, onDelete }: Props) {
  const [url, setUrl] = useState(initial?.url ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [auto, setAuto] = useState(!initial); // başlık elle değiştirilene kadar URL'den doldurulur
  const [desc, setDesc] = useState(initial?.desc ?? '');
  const [kind, setKind] = useState<Kind>(initial?.icon?.type ?? 'auto');
  const [iconUrl, setIconUrl] = useState(initial?.icon?.type === 'icon' ? initial.icon.value : '');
  const [iconName, setIconName] = useState(initial?.icon?.type === 'icon' ? initial.icon.name : undefined);
  const [picking, setPicking] = useState(false);
  const [img, setImg] = useState(initial?.icon?.type === 'image' ? initial.icon.value : '');
  const [err, setErr] = useState('');
  const urlRef = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => urlRef.current?.focus(), []);

  const norm = normalizeUrl(url);
  const onUrl = (v: string) => {
    setUrl(v);
    setErr('');
    if (auto) {
      const n = normalizeUrl(v);
      setTitle(n ? host(n) : '');
    }
  };

  const submit = (again: boolean) => {
    if (!norm) {
      setErr('Geçerli bir http/https adresi gir.');
      urlRef.current?.focus();
      return;
    }
    const link: Link = { id: initial?.id ?? uid(), title: title.trim() || host(norm), url: norm };
    if (desc.trim()) link.desc = desc.trim().slice(0, 200);
    if (kind === 'icon' && iconUrl) link.icon = { type: 'icon', value: iconUrl, name: iconName };
    if (kind === 'image' && img) link.icon = { type: 'image', value: img };
    onSave(link, again);
    if (again) {
      setUrl(''); setTitle(''); setDesc(''); setAuto(true); setKind('auto'); setIconUrl(''); setIconName(undefined); setImg(''); setErr('');
      urlRef.current?.focus();
    }
  };

  const pickImage = async (f: File | undefined) => {
    if (!f) return;
    try {
      setImg(await processIcon(f));
      setKind('image');
      setErr('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Görsel yüklenemedi.');
    }
  };

  const previewIcon = kind === 'icon' && iconUrl ? { type: 'icon' as const, value: iconUrl } : kind === 'image' && img ? { type: 'image' as const, value: img } : undefined;

  return (
    <form
      class="linkform"
      onSubmit={(e) => { e.preventDefault(); submit(false); }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.stopPropagation(); onCancel(); }
        else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(true); }
      }}
    >
      <label>
        Adres
        <input ref={urlRef} class="fi" value={url} placeholder="https://…" inputMode="url" autocomplete="off" onInput={(e) => onUrl((e.currentTarget as HTMLInputElement).value)} />
      </label>
      <label>
        Ad
        <input class="fi" value={title} placeholder="Görünecek isim" autocomplete="off" onInput={(e) => { setTitle((e.currentTarget as HTMLInputElement).value); setAuto(false); }} />
      </label>
      <label>
        Açıklama
        <input class="fi" value={desc} maxLength={200} placeholder="İsteğe bağlı kısa not" autocomplete="off" onInput={(e) => setDesc((e.currentTarget as HTMLInputElement).value)} />
      </label>

      <div class="icon-pick">
        <span>İkon</span>
        <div class="seg" role="group" aria-label="İkon türü">
          {(['auto', 'icon', 'image'] as Kind[]).map((k) => (
            <button
              type="button"
              class={kind === k ? 'on' : ''}
              aria-pressed={kind === k}
              onClick={() => {
                if (k === 'image' && !img) file.current?.click();
                else if (k === 'icon' && !iconUrl) { setKind('icon'); setPicking(true); }
                else setKind(k);
              }}
            >
              {k === 'auto' ? 'Otomatik' : k === 'icon' ? 'İkon' : 'Görsel'}
            </button>
          ))}
        </div>
        {kind === 'icon' && <button type="button" class="link-btn" onClick={() => setPicking(true)}>{iconUrl ? 'Değiştir' : 'Seç'}</button>}
        {kind === 'image' && <button type="button" class="link-btn" onClick={() => file.current?.click()}>Değiştir</button>}
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden onChange={(e) => { const i = e.currentTarget as HTMLInputElement; const f = i.files?.[0]; i.value = ''; void pickImage(f); }} />
      </div>

      {picking && (
        <IconPicker
          onPick={(name, url) => { setIconName(name); setIconUrl(url); setKind('icon'); setPicking(false); }}
          onClose={() => setPicking(false)}
        />
      )}

      <div class="preview" aria-hidden="true">
        <Favicon url={norm ?? 'https://example.com'} title={title || url || '?'} icon={previewIcon} />
        <span class="txt"><span class="t">{title || (norm ? host(norm) : 'Önizleme')}</span>{desc && <span class="d">{desc}</span>}</span>
      </div>

      {err && <p class="err" role="alert">{err}</p>}
      <div class="actions">
        {onDelete && <button type="button" class="danger" onClick={onDelete}>Sil</button>}
        <span class="sp" />
        <button type="button" onClick={onCancel}>Vazgeç</button>
        <button type="submit" class="primary">{initial ? 'Kaydet' : 'Ekle'}</button>
      </div>
      {!initial && <p class="tip">Enter ekler · Ctrl/Cmd+Enter ekleyip yenisini açar</p>}
    </form>
  );
}

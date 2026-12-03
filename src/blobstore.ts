// Tek kayıtlı IndexedDB blob deposu (arka plan görseli). Docs/05: büyük ikili veri IndexedDB'de.
const open = () =>
  new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open('tabora', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blobs');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((res, rej) => {
    const t = db.transaction('blobs', mode);
    const r = fn(t.objectStore('blobs'));
    t.oncomplete = () => { db.close(); res(r.result); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  });
}

export const putBlob = (key: string, blob: Blob) => tx('readwrite', (s) => s.put(blob, key));
export const getBlob = (key: string) => tx<Blob | undefined>('readonly', (s) => s.get(key));
export const delBlob = (key: string) => tx('readwrite', (s) => s.delete(key));

import { useEffect } from 'preact/hooks';

// Geri alınabilir işlem bildirimi (silmeler confirm() yerine buradan geri alınır).
export function Toast({ label, onUndo, onClose }: { label: string; onUndo: () => void; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div class="toast" role="status">
      {label}
      <button onClick={onUndo}>Geri al</button>
    </div>
  );
}

import { useEffect } from 'react';
import { Undo2 } from 'lucide-react';
import { useNotesStore } from '../store/useNotesStore.js';

export default function UndoToast() {
  const toast = useNotesStore((s) => s.undoToast);
  const undoDelete = useNotesStore((s) => s.undoDelete);
  const dismissUndo = useNotesStore((s) => s.dismissUndo);
  const noteId = toast?.note.id ?? null;
  useEffect(() => {
    if (!noteId) return;
    const timer = setTimeout(() => dismissUndo(), 5000);
    return () => clearTimeout(timer);
  }, [noteId, dismissUndo]);
  if (!toast) return null;
  return (
    <div role="status" className="fixed bottom-5 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-3 rounded-md border border-edge bg-surface2 px-3 py-2 shadow-2xl">
      <span className="text-xs text-ink">Note deleted</span>
      <button type="button" onClick={undoDelete} className="flex items-center gap-1.5 rounded bg-copper px-2.5 py-1.5 text-xs font-medium text-white transition-colors duration-tactile hover:brightness-110">
        <Undo2 size={13} /> Undo
      </button>
    </div>
  );
}

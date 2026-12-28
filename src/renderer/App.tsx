import { useEffect } from 'react';
import TitleBar from './components/TitleBar.js';
import Toolbar from './components/Toolbar.js';
import Canvas from './components/Canvas.js';
import CommandPalette from './components/CommandPalette.js';
import UndoToast from './components/UndoToast.js';
import { useNotesStore } from './store/useNotesStore.js';

export default function App() {
  const load = useNotesStore((s) => s.load);
  const loaded = useNotesStore((s) => s.loaded);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      const store = useNotesStore.getState();
      if (k === 'n') { e.preventDefault(); const n = store.addNote(); setTimeout(() => document.querySelector<HTMLTextAreaElement>(`[data-note-id="${n.id}"] textarea`)?.focus(), 30); }
      else if (k === 'k') { e.preventDefault(); store.setCommandPaletteOpen(!store.commandPaletteOpen); }
      else if (k === 'f') { e.preventDefault(); document.getElementById('inline-search')?.focus(); }
      else if (e.key === 'Backspace') {
        const activeId = store.activeNoteId;
        if (activeId) { e.preventDefault(); store.deleteNote(activeId); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!loaded) return <div className="flex h-full items-center justify-center bg-canvas text-sm text-muted">Loading notes…</div>;
  return (
    <div className="flex h-full flex-col bg-canvas text-ink">
      <TitleBar />
      <Toolbar />
      <Canvas />
      <CommandPalette />
      <UndoToast />
    </div>
  );
}

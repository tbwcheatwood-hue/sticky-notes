import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useNotesStore } from '../store/useNotesStore.js';
import { filterNotes } from '../lib/filter.js';
import { accentById } from '../../shared/types.js';

export default function CommandPalette() {
  const open = useNotesStore((s) => s.commandPaletteOpen);
  const setOpen = useNotesStore((s) => s.setCommandPaletteOpen);
  const notes = useNotesStore((s) => s.notes);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = filterNotes(notes, query).slice(0, 20);
  useEffect(() => {
    if (open) { setQuery(''); setHighlight(0); setTimeout(() => inputRef.current?.focus(), 20); }
  }, [open ]);
  useEffect(() => setHighlight(0), [query]);
  if (!open) return null;
  const select = (id: string) => {
    const store = useNotesStore.getState();
    store.setActiveNoteId(id); store.bringToFront(id); setOpen(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(results.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(0, h - 1)); }
    else if (e.key === 'Enter' && results[highlight]) { e.preventDefault(); select(results[highlight].id); }
    else if (e.key === 'Escape') setOpen(false);
  };
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 pt-24" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal aria-label="Search notes" className="w-[560px] max-w-[92vw] overflow-hidden rounded-md border border-edge bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-edge px-3 py-2.5">
          <Search size={16} className="text-muted" />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey}
            placeholder="Search text, #tag, or color — e.g. copper, #work, checklist"
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted" />
          <kbd className="text-[10px] text-muted">ESC</kbd>
        </div>
        <div className="max-h-[380px] overflow-y-auto py-1">
          {results.length === 0 && <p className="px-3 py-6 text-center text-xs text-muted">No matching notes.</p>}
          {results.map((n, i) => (
            <button key={n.id} type="button" onClick={() => select(n.id)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === highlight ? 'bg-surface2' : ''}`}>
              <span className="h-3 w-1.5 shrink-0 rounded" style={{ backgroundColor: accentById(n.color).hex }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] text-ink">{n.content.split('\n').find((l) => l.trim())?.replace(/^#+\s*/, '') || '(empty note)'}</span>
                <span className="text-[11px] text-muted">{accentById(n.color).name}{n.tags.length ? ` · ${n.tags.map((t) => `#${t}`).join(' ')}` : ''}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="border-t border-edge px-3 py-2 text-[11px] text-muted">↑↓ navigate · Enter open · Esc close</div>
      </div>
    </div>
  );
}

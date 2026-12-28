import { LayoutGrid, Move, Plus, Search } from 'lucide-react';
import { useNotesStore } from '../store/useNotesStore';
import { filterNotes } from '../lib/filter';

export default function Toolbar() {
  const notes = useNotesStore((s) => s.notes);
  const searchQuery = useNotesStore((s) => s.searchQuery);
  const setSearchQuery = useNotesStore((s) => s.setSearchQuery);
  const layoutMode = useNotesStore((s) => s.layoutMode);
  const setLayoutMode = useNotesStore((s) => s.setLayoutMode);
  const addNote = useNotesStore((s) => s.addNote);

  const visibleCount = searchQuery.trim() ? filterNotes(notes, searchQuery).length : notes.length;

  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-edge bg-canvas px-3">
      <button
        type="button"
        onClick={() => {
          const note = addNote();
          setTimeout(() => {
            const el = document.querySelector<HTMLTextAreaElement>(
              `[data-note-id="${note.id}"] textarea`,
            );
            el?.focus();
          }, 30);
        }}
        className="flex items-center gap-1.5 rounded bg-copper px-2.5 py-1.5 text-xs font-medium text-white transition-colors duration-tactile hover:brightness-110"
      >
        <Plus size={14} /> New note
      </button>

      <div className="relative w-72">
        <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          id="inline-search"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setSearchQuery('');
              e.currentTarget.blur();
            }
          }}
          placeholder="Filter notes…  (Ctrl+F)"
          className="h-8 w-full rounded border border-edge bg-surface pl-8 pr-8 text-xs text-ink outline-none placeholder:text-muted focus:border-muted"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear filter"
            onClick={() => setSearchQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-ink"
          >
            ✕
          </button>
        )}
      </div>

      <span className="text-xs text-muted">
        {searchQuery.trim() ? `${visibleCount} of ${notes.length}` : `${notes.length} note${notes.length === 1 ? '' : 's'}`}
      </span>

      <div className="ml-auto flex items-center gap-2">
        <span className="text-xs text-muted">Ctrl+K search · Ctrl+N new</span>
        <div className="flex overflow-hidden rounded border border-edge">
          <button
            type="button"
            title="Freeform canvas"
            aria-pressed={layoutMode === 'freeform'}
            onClick={() => setLayoutMode('freeform')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs transition-colors duration-tactile ${
              layoutMode === 'freeform' ? 'bg-surface2 text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Move size={13} /> Freeform
          </button>
          <button
            type="button"
            title="Masonry grid"
            aria-pressed={layoutMode === 'grid'}
            onClick={() => setLayoutMode('grid')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs transition-colors duration-tactile ${
              layoutMode === 'grid' ? 'bg-surface2 text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <LayoutGrid size={13} /> Grid
          </button>
        </div>
      </div>
    </div>
  );
}

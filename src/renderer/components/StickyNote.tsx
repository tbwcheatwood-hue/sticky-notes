import { useRef, useState } from 'react';
import { GripHorizontal, Palette, Pin, Trash2 } from 'lucide-react';
import { ACCENTS, accentById, type Note } from '../../shared/types.js';
import { useNotesStore } from '../store/useNotesStore.js';
import NoteEditor from './NoteEditor.js';

export default function StickyNote({ note, grid }: { note: Note; grid: boolean }) {
  const updateNote = useNotesStore((s) => s.updateNote);
  const bringToFront = useNotesStore((s) => s.bringToFront);
  const setActiveNoteId = useNotesStore((s) => s.setActiveNoteId);
  const deleteNote = useNotesStore((s) => s.deleteNote);
  const togglePin = useNotesStore((s) => s.togglePin);
  const setColor = useNotesStore((s) => s.setColor);
  const [pickerOpen, setPickerOpen] = useState(false);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const resizeRef = useRef<{ sx: number; sy: number; w: number; h: number } | null>(null);
  const accent = accentById(note.color);
  const activate = () => { bringToFront(note.id); setActiveNoteId(note.id); };
  const onDragStart = (e: React.PointerEvent) => {
    if (grid || note.pinned) return;
    e.stopPropagation(); activate();
    dragRef.current = { dx: e.clientX - note.x, dy: e.clientY - note.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    updateNote(note.id, { x: Math.max(0, e.clientX - dragRef.current.dx), y: Math.max(0, e.clientY - dragRef.current.dy) });
  };
  const onDragEnd = () => { dragRef.current = null; };
  const onResizeStart = (e: React.PointerEvent) => {
    if (grid) return; e.stopPropagation(); activate();
    resizeRef.current = { sx: e.clientX, sy: e.clientY, w: note.width, h: note.height };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onResizeMove = (e: React.PointerEvent) => {
    const r = resizeRef.current; if (!r) return;
    updateNote(note.id, { width: Math.min(900, Math.max(180, r.w + e.clientX - r.sx)), height: Math.min(1000, Math.max(140, r.h + e.clientY - r.sy)) });
  };
  const onResizeEnd = () => { resizeRef.current = null; };
  return (
    <article data-note-id={note.id} onPointerDown={activate}
      className="flex flex-col overflow-hidden rounded-md border border-edge bg-surface shadow-lg transition-shadow duration-tactile"
      style={grid ? { width: '100%', height: note.height, zIndex: note.zIndex }
        : { position: 'absolute', left: note.x, top: note.y, width: note.width, height: note.height, zIndex: note.zIndex, cursor: note.pinned ? 'default' : 'default' }}>
      <div className="h-1.5 shrink-0" style={{ backgroundColor: accent.hex }} />
      <header onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}
        className={`flex h-8 shrink-0 items-center gap-1 border-b border-edge px-2 ${grid || note.pinned ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}`}
        title={note.pinned ? 'Pinned notes cannot be dragged' : 'Drag to move'}>
        <GripHorizontal size={14} className="shrink-0 text-muted" />
        {note.pinned && <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">Pinned</span>}
        <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{note.tags.map((t) => `#${t}`).join(' ') || accent.name}</span>
        <div className="relative">
          <button type="button" aria-label="Change accent color" onClick={(e) => { e.stopPropagation(); setPickerOpen((v) => !v); }}
            className="rounded p-1 text-muted hover:bg-surface2 hover:text-ink"><Palette size={14} /></button>
          {pickerOpen && (
            <div className="absolute right-0 top-7 z-50 flex gap-1.5 rounded border border-edge bg-surface2 p-2 shadow-xl">
              {ACCENTS.map((a) => (
                <button key={a.id} type="button" title={a.name} aria-label={a.name} onClick={(e) => { e.stopPropagation(); setColor(note.id, a.id); setPickerOpen(false); }}
                  className={`h-6 w-6 rounded-full border-2 ${note.color === a.id ? 'border-ink' : 'border-transparent'}`}
                  style={{ backgroundColor: a.hex }} />
              ))}
            </div>
          )}
        </div>
        <button type="button" aria-label={note.pinned ? 'Unpin note' : 'Pin note'} aria-pressed={note.pinned}
          onClick={(e) => { e.stopPropagation(); togglePin(note.id); }}
          className={`rounded p-1 hover:bg-surface2 ${note.pinned ? 'text-ink' : 'text-muted hover:text-ink'}`}>
          <Pin size={14} fill={note.pinned ? 'currentColor' : 'none'} />
        </button>
        <button type="button" aria-label="Delete note" title={note.pinned ? 'Unpin to delete' : 'Delete (Ctrl+Backspace)'}
          disabled={note.pinned} onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}
          className="rounded p-1 text-muted hover:bg-surface2 hover:text-crimson disabled:cursor-not-allowed disabled:opacity-30">
          <Trash2 size={14} />
        </button>
      </header>
      <NoteEditor value={note.content} height={note.height - 44} onChange={(content) => updateNote(note.id, { content })} />
      {!grid && (
        <div onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd}
          className="absolute bottom-0 right-0 h-5 w-5 cursor-nwse-resize"
          style={{ background: 'linear-gradient(135deg, transparent 50%, #9AA3B2 50%, #9AA3B2 60%, transparent 60%, transparent 70%, #9AA3B2 70%, #9AA3B2 80%, transparent 80%)' }}
          aria-label="Resize note" />
      )}
    </article>
  );
}

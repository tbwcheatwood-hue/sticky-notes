import { useRef, useState } from 'react';
import { Home, Minus, Plus, StickyNote as StickyIcon } from 'lucide-react';
import { useNotesStore } from '../store/useNotesStore.js';
import { filterNotes } from '../lib/filter.js';
import StickyNote from './StickyNote.js';

export default function Canvas() {
  const notes = useNotesStore((s) => s.notes);
  const layoutMode = useNotesStore((s) => s.layoutMode);
  const searchQuery = useNotesStore((s) => s.searchQuery);
  const setActiveNoteId = useNotesStore((s) => s.setActiveNoteId);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const panRef = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null);
  const visible = filterNotes(notes, searchQuery);
  const onBgDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setActiveNoteId(null);
    panRef.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onBgMove = (e: React.PointerEvent) => {
    const p = panRef.current; if (!p) return;
    setPan({ x: p.px + e.clientX - p.sx, y: p.py + e.clientY - p.sy });
  };
  const onWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((z) => Math.min(1.6, Math.max(0.6, z * (e.deltaY < 0 ? 1.08 : 0.92))));
  };
  const resetView = () => { setPan({ x: 0, y: 0 }); setZoom(1); };
  if (layoutMode === 'grid') {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto bg-canvas" onClick={() => setActiveNoteId(null)}>
        <div className="columns-1 gap-4 p-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {visible.length === 0 ? <EmptyState query={searchQuery} /> : visible.map((n) => (
            <div key={n.id} className="mb-4 break-inside-avoid"><StickyNote note={n} grid /></div>
          ))}
        </div>
        <ZoomControls zoom={zoom} setZoom={setZoom} resetView={resetView} />
      </div>
    );
  }
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-canvas"
      onPointerDown={onBgDown} onPointerMove={onBgMove} onPointerUp={() => { panRef.current = null; }} onPointerCancel={() => { panRef.current = null; }}
      onWheel={onWheel} onClick={(e) => { if (e.target === e.currentTarget) setActiveNoteId(null); }}>
      <div className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
        {visible.map((n) => <StickyNote key={n.id} note={n} grid={false} />)}
      </div>
      {visible.length === 0 && <EmptyState query={searchQuery} />}
      <ZoomControls zoom={zoom} setZoom={setZoom} resetView={resetView} />
    </div>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center text-muted">
      <StickyIcon size={28} className="text-edge" />
      <p className="text-sm">{query.trim() ? `No notes match “${query}”.` : 'No notes yet.'}</p>
      <p className="text-xs">Press <kbd className="text-ink">Ctrl+N</kbd> to create one, or drag the canvas to pan · Ctrl+scroll to zoom.</p>
    </div>
  );
}

function ZoomControls({ zoom, setZoom, resetView }: { zoom: number; setZoom: (fn: (z: number) => number) => void; resetView: () => void }) {
  return (
    <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded border border-edge bg-surface px-1 py-1 shadow-lg">
      <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))} className="rounded p-1.5 text-muted hover:bg-surface2 hover:text-ink"><Minus size={14} /></button>
      <span className="w-12 text-center text-xs tabular-nums text-muted">{Math.round(zoom * 100)}%</span>
      <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.6, z + 0.1))} className="rounded p-1.5 text-muted hover:bg-surface2 hover:text-ink"><Plus size={14} /></button>
      <button type="button" aria-label="Reset view" onClick={resetView} className="rounded p-1.5 text-muted hover:bg-surface2 hover:text-ink"><Home size={14} /></button>
    </div>
  );
}

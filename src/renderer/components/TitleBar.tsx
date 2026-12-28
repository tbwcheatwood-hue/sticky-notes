import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, Download, FileUp, Loader2, Minus, Pin, Square, StickyNote, X } from 'lucide-react';
import { useNotesStore } from '../store/useNotesStore';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className="relative h-5 w-9 shrink-0 rounded-full border border-edge bg-surface2 transition-colors duration-tactile hover:border-muted"
      style={{ backgroundColor: checked ? '#B87333' : undefined }}
    >
      <span
        className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-ink shadow transition-all duration-tactile"
        style={{ left: checked ? 'calc(100% - 1.125rem)' : '0.125rem' }}
      />
    </button>
  );
}

export default function TitleBar() {
  const saveStatus = useNotesStore((s) => s.saveStatus);
  const alwaysOnTop = useNotesStore((s) => s.alwaysOnTop);
  const toggleAlwaysOnTop = useNotesStore((s) => s.toggleAlwaysOnTop);
  const mergeImported = useNotesStore((s) => s.mergeImported);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void window.electronAPI.isWindowMaximized().then(setIsMaximized).catch(() => undefined);
  }, []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 3500);
  };

  const handleExport = async (format: 'markdown' | 'json') => {
    setMenuOpen(false);
    const result = await window.electronAPI.exportNotes(format);
    if (result.ok) showNotice(`Exported to ${result.filePath ?? 'file'}`);
    else if (!result.canceled && result.error) showNotice(`Export failed: ${result.error}`);
  };

  const handleImport = async () => {
    setMenuOpen(false);
    const result = await window.electronAPI.importNotes();
    if (result.ok && result.notes) {
      mergeImported(result.notes);
      showNotice(`Imported ${result.notes.length} note(s) from ${result.format ?? 'file'}.`);
    } else if (!result.canceled && result.error) {
      showNotice(`Import failed: ${result.error}`);
    }
  };

  return (
    <header
      className="relative flex h-11 shrink-0 items-center gap-3 border-b border-edge bg-surface px-3 select-none"
      style={{ WebkitAppRegion: 'drag' } as CSSProperties}
    >
      <div className="flex items-center gap-2 text-ink">
        <StickyNote size={16} className="text-copper" />
        <span className="text-[13px] font-semibold tracking-wide">Sticky Notes</span>
      </div>

      <div
        className="flex items-center gap-2 text-xs"
        style={{ WebkitAppRegion: 'no-drag' } as CSSProperties}
        aria-live="polite"
      >
        {saveStatus === 'saving' || saveStatus === 'dirty' ? (
          <span className="flex items-center gap-1.5 text-muted">
            <Loader2 size={13} className="animate-spin" /> Saving…
          </span>
        ) : saveStatus === 'error' ? (
          <span className="text-crimson">Save failed</span>
        ) : saveStatus === 'saved' ? (
          <span className="flex items-center gap-1.5 text-muted">
            <Check size={13} className="text-olive" /> Saved locally
          </span>
        ) : (
          <span className="text-muted">Local only</span>
        )}
        {notice && <span className="max-w-[420px] truncate text-muted">{notice}</span>}
      </div>

      <div className="ml-auto flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as CSSProperties}>
        <label className="flex items-center gap-2 text-xs text-muted">
          <Pin size={13} /> Always on top
          <ToggleSwitch checked={alwaysOnTop} onChange={() => void toggleAlwaysOnTop()} label="Always on top" />
        </label>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded border border-edge px-2 py-1 text-xs text-ink transition-colors duration-tactile hover:bg-surface2"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <Download size={13} /> Export / Import
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-9 z-50 w-52 rounded border border-edge bg-surface2 py-1 shadow-xl"
            >
              <button type="button" role="menuitem" onClick={() => void handleExport('markdown')} className="block w-full px-3 py-2 text-left text-xs text-ink hover:bg-edge">
                Export as Markdown (.md)
              </button>
              <button type="button" role="menuitem" onClick={() => void handleExport('json')} className="block w-full px-3 py-2 text-left text-xs text-ink hover:bg-edge">
                Export as JSON (.json)
              </button>
              <div className="my-1 border-t border-edge" />
              <button type="button" role="menuitem" onClick={() => void handleImport()} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink hover:bg-edge">
                <FileUp size={13} /> Import Markdown / JSON…
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center">
          <button
            type="button"
            aria-label="Minimize"
            onClick={() => void window.electronAPI.minimizeWindow()}
            className="flex h-8 w-10 items-center justify-center text-muted transition-colors duration-tactile hover:bg-surface2 hover:text-ink"
          >
            <Minus size={15} />
          </button>
          <button
            type="button"
            aria-label={isMaximized ? 'Restore' : 'Maximize'}
            onClick={() => void window.electronAPI.toggleMaximizeWindow().then(setIsMaximized)}
            className="flex h-8 w-10 items-center justify-center text-muted transition-colors duration-tactile hover:bg-surface2 hover:text-ink"
          >
            <Square size={13} />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={() => void window.electronAPI.closeWindow()}
            className="flex h-8 w-10 items-center justify-center text-muted transition-colors duration-tactile hover:bg-crimson hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}

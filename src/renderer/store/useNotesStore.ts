import { create } from 'zustand';
import {
  ACCENTS,
  emptyStore,
  parseHashtags,
  type AccentColorId,
  type LayoutMode,
  type Note,
} from '../../shared/types.js';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

interface UndoToast {
  note: Note;
}

interface NotesState {
  notes: Note[];
  layoutMode: LayoutMode;
  alwaysOnTop: boolean;
  searchQuery: string;
  commandPaletteOpen: boolean;
  activeNoteId: string | null;
  saveStatus: SaveStatus;
  loaded: boolean;
  undoToast: UndoToast | null;

  load: () => Promise<void>;
  addNote: (color?: AccentColorId) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  undoDelete: () => void;
  dismissUndo: () => void;
  bringToFront: (id: string) => void;
  togglePin: (id: string) => void;
  setColor: (id: string, color: AccentColorId) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  toggleAlwaysOnTop: () => Promise<void>;
  setSearchQuery: (q: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setActiveNoteId: (id: string | null) => void;
  mergeImported: (incoming: Note[]) => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveInFlight = false;

function seedNotes(): Note[] {
  const now = Date.now();
  const seeds: Array<Pick<Note, 'content' | 'color' | 'x' | 'y' | 'width' | 'height'>> = [
    {
      content:
        '# Welcome\n\nThis is a **local-first** sticky note. Everything stays on this machine — no cloud, no telemetry.\n\n- Drag me by the accent bar\n- Resize from the corner\n- Press `Ctrl+K` to search\n\n#welcome #getting-started',
      color: 'copper',
      x: 48,
      y: 40,
      width: 320,
      height: 270,
    },
    {
      content:
        '## Markdown checklist\n\n- [x] Headings, **bold**, *italic*, `inline code`\n- [x] Bullet lists\n- [ ] Click a checkbox in Preview mode\n- [ ] Try `Ctrl+N` for a new note\n\nSwitch to Preview with the eye button.',
      color: 'slate',
      x: 410,
      y: 56,
      width: 320,
      height: 280,
    },
    {
      content:
        '### Try it\n\n1. Pin a note (pin icon) — pinned notes cannot be dragged or deleted.\n2. Toggle **Grid** in the toolbar for a clean masonry view.\n3. Toggle **Always on top** to keep this window floating.\n4. Export from the title bar to Markdown or JSON.',
      color: 'olive',
      x: 80,
      y: 360,
      width: 340,
      height: 220,
    },
  ];
  return seeds.map((s, i) => ({
    id: crypto.randomUUID(),
    tags: parseHashtags(s.content),
    pinned: false,
    zIndex: i + 1,
    createdAt: now,
    updatedAt: now,
    ...s,
  }));
}

export const useNotesStore = create<NotesState>((set, get) => {
  const scheduleSave = () => {
    set({ saveStatus: 'dirty' });
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const { notes, layoutMode, alwaysOnTop } = get();
      const maxZ = notes.reduce((m, n) => Math.max(m, n.zIndex), 0);
      const store = {
        ...emptyStore(),
        notes,
        nextZIndex: maxZ + 1,
        layoutMode,
        alwaysOnTop,
      };
      set({ saveStatus: 'saving' });
      if (saveInFlight) {
        // A save is already running; re-schedule after it finishes.
        saveTimer = setTimeout(scheduleSave, 150);
        return;
      }
      saveInFlight = true;
      try {
        const result = await window.electronAPI.saveNotes(store);
        saveInFlight = false;
        set({ saveStatus: result.ok ? 'saved' : 'error' });
      } catch {
        saveInFlight = false;
        set({ saveStatus: 'error' });
      }
    }, 300);
  };

  return {
    notes: [],
    layoutMode: 'freeform',
    alwaysOnTop: false,
    searchQuery: '',
    commandPaletteOpen: false,
    activeNoteId: null,
    saveStatus: 'idle',
    loaded: false,
    undoToast: null,

    load: async () => {
      const loaded = await window.electronAPI.loadNotes();
      if (!loaded.existed || loaded.notes.length === 0) {
        // First run only: seed examples. A corrupt file reports existed=true,
        // and an existing-but-empty store (user deleted everything) is respected.
        if (!loaded.existed) {
          const seeds = seedNotes();
          set({
            notes: seeds,
            layoutMode: loaded.layoutMode,
            alwaysOnTop: loaded.alwaysOnTop,
            loaded: true,
            saveStatus: 'idle',
          });
          scheduleSave();
          return;
        }
      }
      set({
        notes: loaded.notes,
        layoutMode: loaded.layoutMode,
        alwaysOnTop: loaded.alwaysOnTop,
        loaded: true,
        saveStatus: 'idle',
      });
      // Reconcile the persisted preference with the actual window state.
      const actual = await window.electronAPI.isAlwaysOnTop().catch(() => loaded.alwaysOnTop);
      if (actual !== loaded.alwaysOnTop) {
        await window.electronAPI.toggleAlwaysOnTop().catch(() => undefined);
      }
    },

    addNote: (color = ACCENTS[0].id) => {
      const { notes } = get();
      const offset = notes.length % 8;
      const note: Note = {
        id: crypto.randomUUID(),
        content: '',
        tags: [],
        x: 80 + offset * 34,
        y: 56 + offset * 26,
        width: 300,
        height: 240,
        color,
        pinned: false,
        zIndex: notes.reduce((m, n) => Math.max(m, n.zIndex), 0) + 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      set({ notes: [...notes, note], activeNoteId: note.id });
      scheduleSave();
      return note;
    },

    updateNote: (id, patch) => {
      set({
        notes: get().notes.map((n) => {
          if (n.id !== id) return n;
          const isGeometryOnly =
            Object.keys(patch).every((k) => ['x', 'y', 'width', 'height', 'zIndex'].includes(k));
          const next: Note = { ...n, ...patch };
          if (patch.content !== undefined) {
            next.tags = parseHashtags(patch.content);
            next.updatedAt = Date.now();
          } else if (!isGeometryOnly) {
            next.updatedAt = Date.now();
          }
          return next;
        }),
      });
      scheduleSave();
    },

    deleteNote: (id) => {
      const note = get().notes.find((n) => n.id === id);
      if (!note || note.pinned) return;
      set({
        notes: get().notes.filter((n) => n.id !== id),
        activeNoteId: get().activeNoteId === id ? null : get().activeNoteId,
        undoToast: { note },
      });
      scheduleSave();
    },

    undoDelete: () => {
      const toast = get().undoToast;
      if (!toast) return;
      set({
        notes: [...get().notes, toast.note],
        undoToast: null,
        activeNoteId: toast.note.id,
      });
      scheduleSave();
    },

    dismissUndo: () => set({ undoToast: null }),

    bringToFront: (id) => {
      const { notes } = get();
      const note = notes.find((n) => n.id === id);
      if (!note) return;
      const top = Math.max(...notes.map((n) => n.zIndex), 0);
      if (note.zIndex >= top) return;
      set({ notes: notes.map((n) => (n.id === id ? { ...n, zIndex: top + 1 } : n)) });
      scheduleSave();
    },

    togglePin: (id) => {
      const note = get().notes.find((n) => n.id === id);
      if (note) get().updateNote(id, { pinned: !note.pinned });
    },

    setColor: (id, color) => get().updateNote(id, { color }),

    setLayoutMode: (mode) => {
      if (get().layoutMode === mode) return;
      set({ layoutMode: mode });
      scheduleSave();
    },

    toggleAlwaysOnTop: async () => {
      const next = await window.electronAPI.toggleAlwaysOnTop();
      set({ alwaysOnTop: next });
      scheduleSave();
    },

    setSearchQuery: (q) => set({ searchQuery: q }),
    setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
    setActiveNoteId: (id) => set({ activeNoteId: id }),

    mergeImported: (incoming) => {
      const existingIds = new Set(get().notes.map((n) => n.id));
      const maxZ = get().notes.reduce((m, n) => Math.max(m, n.zIndex), 0);
      const merged = incoming.map((n, i) => ({
        ...n,
        id: existingIds.has(n.id) ? crypto.randomUUID() : n.id,
        tags: parseHashtags(n.content),
        zIndex: maxZ + i + 1,
      }));
      set({ notes: [...get().notes, ...merged] });
      scheduleSave();
    },
  };
});

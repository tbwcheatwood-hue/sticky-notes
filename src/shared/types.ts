export type AccentColorId = 'copper' | 'olive' | 'lavender' | 'slate' | 'crimson';

export interface Accent {
  id: AccentColorId;
  name: string;
  hex: string;
}

export const ACCENTS: readonly Accent[] = [
  { id: 'copper', name: 'Copper', hex: '#B87333' },
  { id: 'olive', name: 'Olive', hex: '#6B8E23' },
  { id: 'lavender', name: 'Lavender', hex: '#9B8AC4' },
  { id: 'slate', name: 'Slate Blue', hex: '#5E81AC' },
  { id: 'crimson', name: 'Crimson', hex: '#BF616A' },
] as const;

export function accentById(id: AccentColorId): Accent {
  return ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
}

export type LayoutMode = 'freeform' | 'grid';

export interface Note {
  id: string;
  content: string;
  /** Hashtags derived from content (#tag), kept in sync on every edit. */
  tags: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  color: AccentColorId;
  pinned: boolean;
  zIndex: number;
  createdAt: number;
  updatedAt: number;
}

export interface StoreFile {
  version: 1;
  notes: Note[];
  nextZIndex: number;
  layoutMode: LayoutMode;
  alwaysOnTop: boolean;
}

export interface LoadedStore extends StoreFile {
  /** False only when no notes file existed yet (first run). */
  existed: boolean;
}

export interface ExportResult {
  ok: boolean;
  canceled?: boolean;
  filePath?: string;
  error?: string;
}

export interface ImportResult {
  ok: boolean;
  canceled?: boolean;
  format?: 'json' | 'markdown';
  notes?: Note[];
  error?: string;
}

export function emptyStore(): StoreFile {
  return { version: 1, notes: [], nextZIndex: 1, layoutMode: 'freeform', alwaysOnTop: false };
}

export function parseHashtags(content: string): string[] {
  const found = new Set<string>();
  for (const match of content.matchAll(/#([A-Za-z0-9][A-Za-z0-9_-]*)/g)) {
    found.add(match[1].toLowerCase());
  }
  return [...found].sort();
}

export function isValidAccentId(value: unknown): value is AccentColorId {
  return typeof value === 'string' && ACCENTS.some((a) => a.id === value);
}

export function sanitizeNote(raw: unknown, fallbackZ: number): Note | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.length === 0) return null;
  if (typeof r.content !== 'string') return null;
  const now = Date.now();
  return {
    id: r.id,
    content: r.content,
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === 'string') : parseHashtags(r.content),
    x: typeof r.x === 'number' && Number.isFinite(r.x) ? r.x : 40,
    y: typeof r.y === 'number' && Number.isFinite(r.y) ? r.y : 40,
    width: typeof r.width === 'number' && r.width >= 160 ? r.width : 280,
    height: typeof r.height === 'number' && r.height >= 120 ? r.height : 220,
    color: isValidAccentId(r.color) ? r.color : 'copper',
    pinned: r.pinned === true,
    zIndex: typeof r.zIndex === 'number' && Number.isFinite(r.zIndex) ? r.zIndex : fallbackZ,
    createdAt: typeof r.createdAt === 'number' ? r.createdAt : now,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : now,
  };
}

/** Validate an unknown parsed JSON value as a StoreFile. Returns null when corrupt. */
export function parseStoreFile(raw: unknown): StoreFile | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.version !== 1 || !Array.isArray(r.notes)) return null;
  const notes: Note[] = [];
  let maxZ = 0;
  for (const entry of r.notes) {
    const note = sanitizeNote(entry, maxZ + 1);
    if (!note) return null; // one bad entry => treat whole file as corrupt
    maxZ = Math.max(maxZ, note.zIndex);
    notes.push(note);
  }
  return {
    version: 1,
    notes,
    nextZIndex: typeof r.nextZIndex === 'number' && r.nextZIndex > maxZ ? r.nextZIndex : maxZ + 1,
    layoutMode: r.layoutMode === 'grid' ? 'grid' : 'freeform',
    alwaysOnTop: r.alwaysOnTop === true,
  };
}

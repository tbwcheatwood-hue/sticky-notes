import { ACCENTS, parseHashtags, type Note } from '../shared/types.js';

/** Serialize notes to Markdown. Metadata is stored in an HTML comment so it
 *  round-trips losslessly while the body stays human-readable. */
export function notesToMarkdown(notes: Note[]): string {
  const blocks = notes.map((n) => {
    const meta = {
      id: n.id,
      color: n.color,
      x: Math.round(n.x),
      y: Math.round(n.y),
      width: Math.round(n.width),
      height: Math.round(n.height),
      pinned: n.pinned,
      zIndex: n.zIndex,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    };
    const body = n.content.trim().length > 0 ? n.content.trimEnd() : '(empty note)';
    return `<!-- sticky-note: ${JSON.stringify(meta)} -->\n${body}\n`;
  });
  return `# Sticky Notes Export\n\nExported ${new Date().toISOString()} — ${notes.length} note(s)\n\n${blocks.join('\n---\n\n')}`;
}

/** Parse a Markdown file produced by notesToMarkdown (or hand-written with the
 *  same comment markers). Returns null when no sticky-note blocks are found. */
export function markdownToNotes(text: string): Note[] | null {
  const pattern = /<!--\s*sticky-note:\s*(\{[^}]*\})\s*-->\s*\n([\s\S]*?)(?=\n---\n\n<!--\s*sticky-note:|\n---\s*$|$)/g;
  const notes: Note[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    let meta: Record<string, unknown>;
    try {
      meta = JSON.parse(match[1]) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (typeof meta.id !== 'string' || meta.id.length === 0) continue;
    const content = match[2].replace(/^---\s*$/gm, '').trim();
    notes.push({
      id: meta.id,
      content: content === '(empty note)' ? '' : content,
      tags: [],
      x: typeof meta.x === 'number' ? meta.x : 40,
      y: typeof meta.y === 'number' ? meta.y : 40,
      width: typeof meta.width === 'number' && meta.width >= 160 ? meta.width : 280,
      height: typeof meta.height === 'number' && meta.height >= 120 ? meta.height : 220,
      color: ACCENTS.some((a) => a.id === meta.color) ? (meta.color as Note['color']) : 'copper',
      pinned: meta.pinned === true,
      zIndex: typeof meta.zIndex === 'number' ? meta.zIndex : notes.length + 1,
      createdAt: typeof meta.createdAt === 'number' ? meta.createdAt : Date.now(),
      updatedAt: typeof meta.updatedAt === 'number' ? meta.updatedAt : Date.now(),
    });
    // Keep tags derived from content, matching the renderer's invariant.
    notes[notes.length - 1].tags = parseHashtags(notes[notes.length - 1].content);
  }
  return notes.length > 0 ? notes : null;
}

import { accentById, type Note } from '../../shared/types.js';

/**
 * Matches a query against note text, hashtags, and accent-color name.
 * `#tag` queries match tags only; anything else is a substring search
 * (case-insensitive) across content, tags, and color name.
 */
export function noteMatches(note: Note, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return true;
  if (q.startsWith('#')) {
    return note.tags.includes(q.slice(1).toLowerCase());
  }
  if (note.content.toLowerCase().includes(q)) return true;
  if (note.tags.some((t) => t.includes(q))) return true;
  if (accentById(note.color).name.toLowerCase().includes(q)) return true;
  if (note.color.toLowerCase().includes(q)) return true;
  return false;
}

export function filterNotes(notes: Note[], query: string): Note[] {
  return notes.filter((n) => noteMatches(n, query));
}

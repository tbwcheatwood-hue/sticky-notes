import DOMPurify from 'dompurify';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

/**
 * Render Markdown to HTML and sanitize it with DOMPurify.
 * Script/style/form/iframe and all on* handlers are stripped, so pasted
 * content can never execute code in the renderer.
 */
export function renderMarkdown(content: string): string {
  const html = marked.parse(content, { async: false }) as string;
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'form', 'object', 'embed', 'base', 'link', 'meta'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
    ALLOW_DATA_ATTR: false,
  });
}

/** Toggle the nth `- [ ]` / `- [x]` checklist line in source. Returns null if index is out of range. */
export function toggleChecklistAt(content: string, index: number): string | null {
  const lines = content.split('\n');
  let seen = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^(\s*-\s*\[)([ xX])(\]\s.*)$/.exec(lines[i]);
    if (match) {
      seen += 1;
      if (seen === index) {
        lines[i] = `${match[1]}${match[2].toLowerCase() === 'x' ? ' ' : 'x'}${match[3]}`;
        return lines.join('\n');
      }
    }
  }
  return null;
}

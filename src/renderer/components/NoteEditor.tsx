import { useCallback, useRef, useState } from 'react';
import { Bold, Code2, Eye, Heading1, Italic, List, ListChecks, PencilLine } from 'lucide-react';
import { renderMarkdown, toggleChecklistAt } from '../lib/markdown';

interface NoteEditorProps {
  value: string;
  onChange: (next: string) => void;
  height: number;
}

export default function NoteEditor({ value, onChange }: NoteEditorProps) {
  // `height` is accepted for API stability; layout is flex-driven so the editor fills the note.
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  const insertAtCursor = useCallback(
    (before: string, after: string, placeholder = '') => {
      const el = textareaRef.current;
      if (!el) {
        onChange(`${value}${before}${placeholder}${after}`);
        return;
      }
      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const selected = value.slice(start, end) || placeholder;
      const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + before.length + selected.length + after.length;
        el.setSelectionRange(pos, pos);
      });
    },
    [value, onChange],
  );

  const insertLine = useCallback(
    (prefix: string) => {
      const el = textareaRef.current;
      if (!el) {
        onChange(value ? `${value}\n${prefix}` : prefix);
        return;
      }
      const start = el.selectionStart ?? value.length;
      const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const next = `${value.slice(0, lineStart)}${prefix}${value.slice(lineStart)}`;
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(lineStart + prefix.length, lineStart + prefix.length);
      });
    },
    [value, onChange],
  );

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName !== 'INPUT' || target.getAttribute('type') !== 'checkbox') return;
    e.preventDefault();
    const boxes = Array.from(e.currentTarget.querySelectorAll('input[type="checkbox"]'));
    const index = boxes.indexOf(target as HTMLInputElement);
    const next = toggleChecklistAt(value, index);
    if (next !== null) onChange(next);
  };

  const tools = [
    { icon: Bold, label: 'Bold', action: () => insertAtCursor('**', '**', 'bold') },
    { icon: Italic, label: 'Italic', action: () => insertAtCursor('*', '*', 'italic') },
    { icon: Code2, label: 'Inline code', action: () => insertAtCursor('`', '`', 'code') },
    { icon: Heading1, label: 'Heading', action: () => insertLine('# ') },
    { icon: List, label: 'Bullet list', action: () => insertLine('- ') },
    { icon: ListChecks, label: 'Checklist', action: () => insertLine('- [ ] ') },
  ] as const;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-0.5 border-b border-edge px-1.5 py-1">
        {tools.map(({ icon: Icon, label, action }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onClick={action}
            className="rounded p-1.5 text-muted transition-colors duration-tactile hover:bg-surface2 hover:text-ink"
          >
            <Icon size={14} />
          </button>
        ))}
        <span className="ml-auto text-[10px] uppercase tracking-wide text-muted">
          {preview ? 'Preview' : 'Markdown'}
        </span>
        <button
          type="button"
          title={preview ? 'Edit Markdown' : 'Preview Markdown'}
          aria-label={preview ? 'Edit Markdown' : 'Preview Markdown'}
          aria-pressed={preview}
          onClick={() => setPreview((v) => !v)}
          className={`rounded p-1.5 transition-colors duration-tactile ${
            preview ? 'bg-surface2 text-ink' : 'text-muted hover:bg-surface2 hover:text-ink'
          }`}
        >
          {preview ? <PencilLine size={14} /> : <Eye size={14} />}
        </button>
      </div>

      {preview ? (
        <div
          className="markdown-body min-h-0 flex-1 overflow-y-auto px-3 py-2 text-[13px] leading-relaxed text-ink"
          onClick={handlePreviewClick}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(value || '*Empty note — switch to edit mode.*') }}
        />
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault();
              const el = e.currentTarget;
              const start = el.selectionStart;
              const end = el.selectionEnd;
              const next = `${value.slice(0, start)}  ${value.slice(end)}`;
              onChange(next);
              requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2));
            }
          }}
          placeholder="Write Markdown…  #tag, - [ ] checklist, **bold**"
          spellCheck={false}
          className="min-h-0 flex-1 resize-none overflow-y-auto bg-transparent px-3 py-2 font-mono text-[13px] leading-relaxed text-ink outline-none placeholder:text-muted"
        />
      )}
    </div>
  );
}

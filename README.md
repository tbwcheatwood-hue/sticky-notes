# Sticky Notes — Local-First Desktop Notes

Fast, minimalist Electron + React 18 + Vite + TypeScript sticky notes.
Zero cloud, zero telemetry, zero tracking. Notes are stored as a local JSON
file in the OS app-data directory (`userData/notes.json`), written atomically
(temp file + rename) after a 300 ms debounce.

## Run in development

```bash
npm install
npm run dev          # Vite on http://localhost:5173 + Electron
```

## Build / package

```bash
npm run typecheck   # strict TypeScript, renderer + main/preload
npm run build        # tsc (main/preload) + vite build (renderer)
npm start            # build + launch packaged-style (file://)

npm run dist:linux   # AppImage + .deb into release/
npm run dist:win     # Windows NSIS installer (run on Windows, or CI with wine)
npm run dist         # platform default via electron-builder
```

## Desktop launcher (Linux)

Installed for this user: `~/Desktop/sticky-notes.desktop` and
`~/.local/share/applications/sticky-notes.desktop` (icon in
`~/.local/share/icons/hicolor/`). Both run `scripts/launch.sh`, which
installs/builds on first run and then starts Electron — so the app also
appears in the GNOME app grid under **Utility**. The source copies live in
`launchers/sticky-notes.desktop` and `assets/icon*.png`.

> Note: `npm run dist:win` must be run on Windows (or CI) — electron-builder
> cannot cross-build a Windows NSIS installer from Linux without Wine.

## Features

- **Freeform canvas** — drag by the header, resize from the corner, click/drag
  brings a note to front (z-index). Pan by dragging empty canvas, Ctrl+scroll
  to zoom. One-click **Grid** toggle switches to a masonry layout.
- **Markdown** — headings, bold/italic, inline code, bullets, and clickable
  `- [ ]` checklists (in Preview mode). Rendered with `marked` + DOMPurify
  sanitization (no raw HTML execution). Toolbar inserts formatting at the cursor.
- **Desktop controls** — frameless custom title bar (minimize / maximize /
  close), Always-on-Top toggle switch, per-note pin (pinned notes cannot be
  dragged or deleted), dark note bodies with a colored accent strip only:
  copper `#B87333`, olive `#6B8E23`, lavender `#9B8AC4`, slate `#5E81AC`,
  crimson `#BF616A`.
- **Shortcuts** — `Ctrl+N` new note · `Ctrl+K` command/search palette
  (text, `#tag`, or color name) · `Ctrl+F` inline filter · `Ctrl+Backspace`
  delete active note with a 5-second **Undo** toast.
- **Persistence** — Zustand state, debounced auto-save on every keystroke,
  “Saved locally” indicator. Corrupt/missing storage is handled safely:
  a corrupt file is renamed to `notes.corrupt-<timestamp>.json` and a clean
  store is initialized. Export/import as Markdown (.md, lossless metadata
  comments) or JSON.

## Architecture

```
src/main/          Electron main process (window, IPC, atomic store, MD/JSON IO)
src/preload/       contextBridge typed IPC bridge (contextIsolation: true)
src/renderer/      React UI
  components/      TitleBar, Toolbar, Canvas, StickyNote, NoteEditor,
                   CommandPalette, UndoToast
  store/           useNotesStore (Zustand)
  lib/            markdown sanitizer + checklist toggling, search/filter
src/shared/        types + validation + ElectronAPI contract
```

## Security

`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
strict CSP in `index.html`, renderer never gets Node APIs — only the typed
`window.electronAPI` bridge. No remote shell, no network calls.

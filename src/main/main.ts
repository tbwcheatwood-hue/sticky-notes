import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { loadStore, saveStore, userDataDir } from './store.js';
import { markdownToNotes, notesToMarkdown } from './markdownIO.js';
import {
  parseStoreFile,
  type ExportResult,
  type ImportResult,
  type LoadedStore,
} from '../shared/types.js';

// CommonJS build: __dirname is provided by Node/Electron.
const isDev = process.env.NODE_ENV === 'development';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 720,
    minHeight: 480,
    frame: false,
    backgroundColor: '#0D0F12',
    show: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());

  if (isDev) {
    void mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function requireWindow(): BrowserWindow | null {
  return mainWindow;
}

async function exportNotes(format: 'markdown' | 'json'): Promise<ExportResult> {
  const win = requireWindow();
  if (!win) return { ok: false, error: 'No window' };
  const store = await loadStore();
  const ext = format === 'markdown' ? 'md' : 'json';
  const result = await dialog.showSaveDialog(win, {
    title: `Export notes as ${format.toUpperCase()}`,
    defaultPath: path.join(userDataDir(), `sticky-notes-export.${ext}`),
    filters:
      format === 'markdown'
        ? [{ name: 'Markdown', extensions: ['md'] }]
        : [{ name: 'JSON', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  try {
    const payload =
      format === 'markdown' ? notesToMarkdown(store.notes) : JSON.stringify(store, null, 2);
    await fs.writeFile(result.filePath, payload, 'utf-8');
    return { ok: true, filePath: result.filePath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function importNotes(): Promise<ImportResult> {
  const win = requireWindow();
  if (!win) return { ok: false, error: 'No window' };
  const result = await dialog.showOpenDialog(win, {
    title: 'Import notes',
    properties: ['openFile'],
    filters: [
      { name: 'JSON or Markdown', extensions: ['json', 'md', 'markdown'] },
      { name: 'JSON', extensions: ['json'] },
      { name: 'Markdown', extensions: ['md', 'markdown'] },
    ],
  });
  if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true };
  const filePath = result.filePaths[0];
  try {
    const text = await fs.readFile(filePath, 'utf-8');
    if (filePath.toLowerCase().endsWith('.json')) {
      const parsed = parseStoreFile(JSON.parse(text) as unknown);
      if (!parsed) return { ok: false, error: 'JSON file is not a valid sticky-notes store.' };
      return { ok: true, format: 'json', notes: parsed.notes };
    }
    const notes = markdownToNotes(text);
    if (!notes) return { ok: false, error: 'No sticky-note blocks found in this Markdown file.' };
    return { ok: true, format: 'markdown', notes };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function registerIpc(): void {
  ipcMain.handle('notes:load', (): Promise<LoadedStore> => loadStore());
  ipcMain.handle('notes:save', async (_event, store: unknown): Promise<{ ok: boolean; error?: string }> => {
    const parsed = parseStoreFile(store);
    if (!parsed) return { ok: false, error: 'Refusing to save invalid store.' };
    try {
      await saveStore(parsed);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle('window:minimize', () => requireWindow()?.minimize());
  ipcMain.handle('window:toggleMaximize', () => {
    const win = requireWindow();
    if (!win) return false;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
    return win.isMaximized();
  });
  ipcMain.handle('window:isMaximized', () => requireWindow()?.isMaximized() ?? false);
  ipcMain.handle('window:close', () => requireWindow()?.close());
  ipcMain.handle('window:toggleAlwaysOnTop', () => {
    const win = requireWindow();
    if (!win) return false;
    const next = !win.isAlwaysOnTop();
    win.setAlwaysOnTop(next, 'floating');
    return next;
  });
  ipcMain.handle('window:isAlwaysOnTop', () => requireWindow()?.isAlwaysOnTop() ?? false);

  ipcMain.handle('notes:export', (_event, format: unknown): Promise<ExportResult> =>
    exportNotes(format === 'markdown' ? 'markdown' : 'json'),
  );
  ipcMain.handle('notes:import', (): Promise<ImportResult> => importNotes());
  ipcMain.handle('app:version', () => app.getVersion());
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

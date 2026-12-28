import type { ExportResult, ImportResult, LoadedStore, StoreFile } from './types.js';

export interface ElectronAPI {
  loadNotes(): Promise<LoadedStore>;
  saveNotes(store: StoreFile): Promise<{ ok: boolean; error?: string }>;
  minimizeWindow(): Promise<void>;
  toggleMaximizeWindow(): Promise<boolean>;
  isWindowMaximized(): Promise<boolean>;
  closeWindow(): Promise<void>;
  toggleAlwaysOnTop(): Promise<boolean>;
  isAlwaysOnTop(): Promise<boolean>;
  exportNotes(format: 'markdown' | 'json'): Promise<ExportResult>;
  importNotes(): Promise<ImportResult>;
  appVersion(): Promise<string>;
}

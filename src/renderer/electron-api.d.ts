import type { ElectronAPI } from '../shared/electron-api.js';

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};

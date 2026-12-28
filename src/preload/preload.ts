import { contextBridge, ipcRenderer } from 'electron';
import type { ElectronAPI } from '../shared/electron-api.js';

const electronAPI: ElectronAPI = {
  loadNotes: () => ipcRenderer.invoke('notes:load'),
  saveNotes: (store) => ipcRenderer.invoke('notes:save', store),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:toggleMaximize'),
  isWindowMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('window:toggleAlwaysOnTop'),
  isAlwaysOnTop: () => ipcRenderer.invoke('window:isAlwaysOnTop'),
  exportNotes: (format) => ipcRenderer.invoke('notes:export', format),
  importNotes: () => ipcRenderer.invoke('notes:import'),
  appVersion: () => ipcRenderer.invoke('app:version'),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  saveDraft: (draft: { id: string; data: unknown }) => ipcRenderer.invoke('save-draft', draft),
  loadDrafts: () => ipcRenderer.invoke('load-drafts'),
  deleteDraft: (id: string) => ipcRenderer.invoke('delete-draft', id),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: { exportFolder?: string; theme?: string }) =>
    ipcRenderer.invoke('save-settings', settings),
  getExportFolder: () => ipcRenderer.invoke('get-export-folder'),
  setExportFolder: () => ipcRenderer.invoke('set-export-folder'),
  savePdfToFile: (buffer: Buffer, filename: string) => ipcRenderer.invoke('save-pdf-to-file', buffer, filename),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

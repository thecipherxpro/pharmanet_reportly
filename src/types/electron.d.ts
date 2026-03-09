export interface ElectronAPI {
  saveDraft: (draft: { id: string; data: unknown }) => Promise<{ ok: boolean }>;
  loadDrafts: () => Promise<{ id: string; data: unknown; updatedAt: string }[]>;
  deleteDraft: (id: string) => Promise<{ ok: boolean }>;
  getSettings: () => Promise<{ exportFolder?: string; theme?: string }>;
  saveSettings: (settings: { exportFolder?: string; theme?: string }) => Promise<unknown>;
  getExportFolder: () => Promise<string | null>;
  setExportFolder: () => Promise<string | null>;
  savePdfToFile: (buffer: Buffer | Uint8Array, filename: string) => Promise<string | null>;
  getAppVersion: () => Promise<string>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

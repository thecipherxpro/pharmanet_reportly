import { ipcMain, dialog } from 'electron';
import Store from 'electron-store';
import fs from 'fs';
import path from 'path';

const draftsStore = new Store<{ drafts: Record<string, { data: unknown; updatedAt: string }> }>({
  name: 'drafts',
  defaults: { drafts: {} },
});

const settingsStore = new Store<{ exportFolder?: string; theme?: string }>({
  name: 'settings',
  defaults: {},
});

export function registerIpcHandlers(): void {
  // Drafts
  ipcMain.handle('save-draft', (_event, draft: { id: string; data: unknown }) => {
    if (!draft || typeof draft.id !== 'string' || !draft.data) {
      throw new Error('Invalid draft data');
    }
    const drafts = draftsStore.get('drafts', {});
    drafts[draft.id] = { data: draft.data, updatedAt: new Date().toISOString() };
    draftsStore.set('drafts', drafts);
    return { ok: true };
  });

  ipcMain.handle('load-drafts', () => {
    const drafts = draftsStore.get('drafts', {});
    return Object.entries(drafts).map(([id, v]) => ({
      id,
      data: v.data,
      updatedAt: v.updatedAt,
    }));
  });

  ipcMain.handle('delete-draft', (_event, id: string) => {
    if (typeof id !== 'string') return;
    const drafts = draftsStore.get('drafts', {});
    delete drafts[id];
    draftsStore.set('drafts', drafts);
    return { ok: true };
  });

  // Settings
  ipcMain.handle('get-settings', () => {
    return settingsStore.store;
  });

  ipcMain.handle('save-settings', (_event, settings: { exportFolder?: string; theme?: string }) => {
    if (!settings || typeof settings !== 'object') return;
    if (settings.exportFolder !== undefined) settingsStore.set('exportFolder', settings.exportFolder);
    if (settings.theme !== undefined) settingsStore.set('theme', settings.theme);
    return settingsStore.store;
  });

  ipcMain.handle('get-export-folder', () => {
    return settingsStore.get('exportFolder') || null;
  });

  ipcMain.handle('set-export-folder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select Export Folder',
    });
    if (!result.canceled && result.filePaths[0]) {
      settingsStore.set('exportFolder', result.filePaths[0]);
      return result.filePaths[0];
    }
    return null;
  });

  // PDF save
  ipcMain.handle('save-pdf-to-file', async (_event, buffer: Buffer | Uint8Array, defaultName: string) => {
    if ((!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) || typeof defaultName !== 'string') {
      throw new Error('Invalid PDF data');
    }
    const data = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    const defaultPath = path.join(
      settingsStore.get('exportFolder') || require('electron').app.getPath('documents'),
      defaultName
    );
    const result = await dialog.showSaveDialog({
      defaultPath,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (result.canceled || !result.filePath) return null;
    fs.writeFileSync(result.filePath, data);
    return result.filePath;
  });

  ipcMain.handle('get-app-version', () => {
    return require('electron').app.getVersion();
  });
}

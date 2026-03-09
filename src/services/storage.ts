// Storage service - wraps electron API when available
// In browser context (e.g. Vite dev without Electron), electronAPI may be undefined

export async function saveDraftLocally(id: string, data: unknown): Promise<void> {
  if (window.electronAPI) {
    await window.electronAPI.saveDraft({ id, data });
  }
}

export async function loadLocalDrafts(): Promise<{ id: string; data: unknown; updatedAt: string }[]> {
  if (window.electronAPI) {
    return window.electronAPI.loadDrafts();
  }
  return [];
}

export async function deleteLocalDraft(id: string): Promise<void> {
  if (window.electronAPI) {
    await window.electronAPI.deleteDraft(id);
  }
}

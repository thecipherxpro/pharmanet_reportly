import { useState, useEffect, useCallback } from 'react';
import { incidentsApi } from '../services/api';
import type { Incident, LocalDraft } from '../types';

interface CloudDraft {
  id: string;
  draft_data_json: Record<string, unknown>;
  updated_at: string;
}

export function useDrafts() {
  const [localDrafts, setLocalDrafts] = useState<LocalDraft[]>([]);
  const [cloudDrafts, setCloudDrafts] = useState<CloudDraft[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLocal = useCallback(async () => {
    if (window.electronAPI) {
      const drafts = await window.electronAPI.loadDrafts();
      setLocalDrafts(
        drafts.map((d) => ({
          id: d.id,
          data: d.data as Partial<Incident>,
          updatedAt: d.updatedAt,
          synced: false,
        }))
      );
    } else {
      setLocalDrafts([]);
    }
  }, []);

  const loadCloud = useCallback(async () => {
    try {
      const drafts = (await incidentsApi.draftsList()) as CloudDraft[];
      setCloudDrafts(drafts);
    } catch {
      setCloudDrafts([]);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadLocal(), loadCloud()]).finally(() => setLoading(false));
  }, [loadLocal, loadCloud]);

  const saveLocalDraft = useCallback(
    async (draft: { id: string; data: Partial<Incident> }) => {
      if (window.electronAPI) {
        await window.electronAPI.saveDraft({
          id: draft.id,
          data: draft.data,
        });
        await loadLocal();
      }
    },
    [loadLocal]
  );

  const deleteLocalDraft = useCallback(
    async (id: string) => {
      if (window.electronAPI) {
        await window.electronAPI.deleteDraft(id);
        await loadLocal();
      }
    },
    [loadLocal]
  );

  const syncToCloud = useCallback(
    async (draft: LocalDraft) => {
      await incidentsApi.saveDraft({ draft_data_json: draft.data });
      await loadCloud();
    },
    [loadCloud]
  );

  const deleteCloudDraft = useCallback(
    async (id: string) => {
      await incidentsApi.deleteDraft(id);
      await loadCloud();
    },
    [loadCloud]
  );

  return {
    localDrafts,
    cloudDrafts,
    loading,
    loadLocal,
    loadCloud,
    saveLocalDraft,
    deleteLocalDraft,
    syncToCloud,
    deleteCloudDraft,
  };
}

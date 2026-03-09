import { Link } from 'react-router-dom';
import { useDrafts } from '../hooks/useDrafts';
import type { Incident } from '../types';

export default function Drafts() {
  const {
    localDrafts,
    cloudDrafts,
    loading,
    deleteLocalDraft,
    syncToCloud,
    deleteCloudDraft,
  } = useDrafts();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-slate-500">Loading drafts...</div>
      </div>
    );
  }

  const renderDraftRow = (
    d: { id: string; data: Partial<Incident>; updatedAt: string },
    type: 'local' | 'cloud'
  ) => {
    const data = d.data as Partial<Incident>;
    return (
      <div
        key={`${type}-${d.id}`}
        className="flex items-center justify-between p-4 border border-slate-100 rounded-lg hover:bg-slate-50"
      >
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-800">
            {data.incident_code || data.medication_name || 'Untitled draft'}
          </p>
          <p className="text-sm text-slate-500">
            {new Date(d.updatedAt).toLocaleString()} • {type === 'local' ? 'Local' : 'Cloud'}
          </p>
        </div>
        <div className="flex gap-2 ml-4">
          <Link
            to="/incidents/new"
            state={{ draft: data }}
            className="px-3 py-1.5 bg-healthcare-teal text-white text-sm rounded hover:bg-healthcare-tealDark"
          >
            Resume
          </Link>
          {type === 'local' && (
            <button
              onClick={() => syncToCloud({ ...d, synced: false })}
              className="px-3 py-1.5 border border-slate-300 text-slate-700 text-sm rounded hover:bg-slate-100"
            >
              Sync
            </button>
          )}
          <button
            onClick={() => (type === 'local' ? deleteLocalDraft(d.id) : deleteCloudDraft(d.id))}
            className="px-3 py-1.5 text-red-600 text-sm hover:bg-red-50 rounded"
          >
            Delete
          </button>
        </div>
      </div>
    );
  };

  const hasLocal = localDrafts.length > 0;
  const hasCloud = cloudDrafts.length > 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Drafts</h1>
      {!hasLocal && !hasCloud ? (
        <div className="bg-white rounded-lg border border-slate-100 p-12 text-center text-slate-500">
          No saved drafts.
        </div>
      ) : (
        <div className="space-y-6">
          {hasLocal && (
            <div>
              <h2 className="text-lg font-medium text-slate-700 mb-3">Local Drafts</h2>
              <div className="space-y-2">
                {localDrafts.map((d) =>
                  renderDraftRow(
                    { id: d.id, data: d.data, updatedAt: d.updatedAt },
                    'local'
                  )
                )}
              </div>
            </div>
          )}
          {hasCloud && (
            <div>
              <h2 className="text-lg font-medium text-slate-700 mb-3">Cloud Drafts</h2>
              <div className="space-y-2">
                {cloudDrafts.map((d) =>
                  renderDraftRow(
                    {
                      id: d.id,
                      data: d.draft_data_json as Partial<Incident>,
                      updatedAt: d.updated_at,
                    },
                    'cloud'
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

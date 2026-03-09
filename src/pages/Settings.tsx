import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { pharmaciesApi } from '../services/api';

export default function Settings() {
  const { user } = useAuth();
  const [pharmacy, setPharmacy] = useState<{ pharmacy_name: string; address: string } | null>(null);
  const [exportFolder, setExportFolder] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const ph = (await pharmaciesApi.get()) as { pharmacy_name?: string; address?: string };
        setPharmacy({ pharmacy_name: ph.pharmacy_name || '', address: ph.address || '' });
      } catch {
        setPharmacy(null);
      }
      if (window.electronAPI) {
        const settings = await window.electronAPI.getSettings();
        setExportFolder(settings.exportFolder || null);
      }
      setLoading(false);
    };
    load();
  }, []);

  const handleSelectExportFolder = async () => {
    if (window.electronAPI) {
      const path = await window.electronAPI.setExportFolder();
      if (path) setExportFolder(path);
    }
  };

  const handleSavePharmacy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pharmacy) return;
    setSaving(true);
    setMessage('');
    try {
      await pharmaciesApi.update(pharmacy);
      setMessage('Pharmacy info saved.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-slate-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold text-slate-800">Settings</h1>

      <div className="bg-white rounded-lg shadow border border-slate-100 p-6">
        <h2 className="text-lg font-medium text-slate-800 mb-4">Account</h2>
        <p className="text-slate-600">
          <span className="font-medium">Name:</span> {user?.full_name}
        </p>
        <p className="text-slate-600 mt-1">
          <span className="font-medium">Email:</span> {user?.email}
        </p>
        <p className="text-slate-600 mt-1">
          <span className="font-medium">Role:</span> {user?.role?.replace('_', ' ')}
        </p>
      </div>

      {user?.role === 'pharmacy_admin' && pharmacy && (
        <form
          onSubmit={handleSavePharmacy}
          className="bg-white rounded-lg shadow border border-slate-100 p-6"
        >
          <h2 className="text-lg font-medium text-slate-800 mb-4">Pharmacy Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Pharmacy Name</label>
              <input
                type="text"
                value={pharmacy.pharmacy_name}
                onChange={(e) => setPharmacy({ ...pharmacy, pharmacy_name: e.target.value })}
                className="w-full px-3 py-2 border rounded-md border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
              <textarea
                value={pharmacy.address}
                onChange={(e) => setPharmacy({ ...pharmacy, address: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border rounded-md border-slate-300"
              />
            </div>
          </div>
          {message && (
            <p className={`mt-2 text-sm ${message.includes('Failed') ? 'text-red-600' : 'text-green-600'}`}>
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="mt-4 px-4 py-2 bg-healthcare-teal text-white rounded-md font-medium hover:bg-healthcare-tealDark disabled:opacity-50"
          >
            Save Pharmacy Info
          </button>
        </form>
      )}

      {window.electronAPI && (
        <div className="bg-white rounded-lg shadow border border-slate-100 p-6">
          <h2 className="text-lg font-medium text-slate-800 mb-4">Export Settings</h2>
          <p className="text-sm text-slate-600 mb-2">Default folder for PDF exports:</p>
          <p className="text-slate-700 font-mono text-sm mb-3">
            {exportFolder || 'Not set (uses Documents)'}
          </p>
          <button
            type="button"
            onClick={handleSelectExportFolder}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md font-medium hover:bg-slate-50"
          >
            Choose Export Folder
          </button>
        </div>
      )}
    </div>
  );
}

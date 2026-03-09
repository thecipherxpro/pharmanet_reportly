import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { incidentsApi } from '../services/api';
import MedicationSearch from '../components/MedicationSearch';
import type { Incident } from '../types';

const INCIDENT_TYPES = [
  'Wrong drug',
  'Wrong strength',
  'Wrong patient',
  'Wrong dose',
  'Wrong route',
  'Omission',
  'Duplicate',
  'Other',
];

const STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'closed', 'archived'] as const;

const defaultForm: Partial<Incident> = {
  incident_code: '',
  incident_date: new Date().toISOString().slice(0, 16),
  medication_name: '',
  din: '',
  strength: '',
  dosage_form: '',
  incident_type: '',
  incident_level: 'actual',
  description: '',
  contributing_factors: '',
  immediate_action: '',
  outcome: '',
  preventive_action: '',
  status: 'draft',
  notes: '',
};

export default function IncidentForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const draftFromState = (location.state as { draft?: Partial<Incident> })?.draft;
  const [form, setForm] = useState<Partial<Incident>>(draftFromState || defaultForm);
  const [loading, setLoading] = useState(!!id && !draftFromState);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isEdit = !!id;

  useEffect(() => {
    if (id) {
      incidentsApi
        .get(id)
        .then((r) => {
          const inc = r as Incident;
          setForm({
            incident_code: inc.incident_code || '',
            incident_date: inc.incident_date?.slice(0, 16) || defaultForm.incident_date,
            medication_name: inc.medication_name || '',
            din: inc.din || '',
            strength: inc.strength || '',
            dosage_form: inc.dosage_form || '',
            incident_type: inc.incident_type || '',
            incident_level: inc.incident_level || 'actual',
            description: inc.description || '',
            contributing_factors: inc.contributing_factors || '',
            immediate_action: inc.immediate_action || '',
            outcome: inc.outcome || '',
            preventive_action: inc.preventive_action || '',
            status: inc.status || 'draft',
            notes: inc.notes || '',
          });
        })
        .catch(() => setError('Failed to load incident'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const update = (k: keyof Incident, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSaveDraft = async () => {
    setSaving(true);
    setError('');
    try {
      const draftId = id || `local-${Date.now()}`;
      if (window.electronAPI) {
        await window.electronAPI.saveDraft({ id: draftId, data: form });
      }
      try {
        if (isEdit) {
          await incidentsApi.update(id!, { ...form, status: 'draft' });
        } else {
          await incidentsApi.create({ ...form, status: 'draft' });
        }
      } catch (apiErr) {
        setError(apiErr instanceof Error ? apiErr.message : 'Draft saved locally; sync failed');
        setSaving(false);
        return;
      }
      navigate('/incidents');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!form.description?.trim()) {
      setError('Description is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await incidentsApi.update(id!, { ...form, status: 'submitted' });
      } else {
        await incidentsApi.create({ ...form, status: 'submitted' });
      }
      navigate('/incidents');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">
        {isEdit ? 'Edit Incident' : 'New Incident Report'}
      </h1>
      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-md text-sm">{error}</div>
      )}
      <div className="bg-white rounded-lg shadow border border-slate-100 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Incident ID</label>
            <input
              type="text"
              value={form.incident_code || ''}
              onChange={(e) => update('incident_code', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
              placeholder="Auto or manual"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date & Time</label>
            <input
              type="datetime-local"
              value={form.incident_date || ''}
              onChange={(e) => update('incident_date', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Medication (Health Canada Database)</label>
          <p className="text-xs text-slate-500 mb-1">Search by brand name or 8-digit DIN to auto-fill fields</p>
          <MedicationSearch
            onSelect={(data) =>
              setForm((f) => ({
                ...f,
                medication_name: data.medication_name,
                din: data.din,
                strength: data.strength,
                dosage_form: data.dosage_form,
              }))
            }
            placeholder="Search medication by name or DIN..."
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Medication Name</label>
            <input
              type="text"
              value={form.medication_name || ''}
              onChange={(e) => update('medication_name', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
              placeholder="Or enter manually"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">DIN</label>
            <input
              type="text"
              value={form.din || ''}
              onChange={(e) => update('din', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
              placeholder="8 digits"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Strength</label>
            <input
              type="text"
              value={form.strength || ''}
              onChange={(e) => update('strength', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Dosage Form</label>
            <input
              type="text"
              value={form.dosage_form || ''}
              onChange={(e) => update('dosage_form', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Incident Type</label>
            <select
              value={form.incident_type || ''}
              onChange={(e) => update('incident_type', e.target.value)}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
            >
              <option value="">Select</option>
              {INCIDENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Near Miss or Actual Incident</label>
          <select
            value={form.incident_level || 'actual'}
            onChange={(e) => update('incident_level', e.target.value as 'near_miss' | 'actual')}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
          >
            <option value="near_miss">Near Miss</option>
            <option value="actual">Actual Incident</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description *</label>
          <textarea
            value={form.description || ''}
            onChange={(e) => update('description', e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Contributing Factors</label>
          <textarea
            value={form.contributing_factors || ''}
            onChange={(e) => update('contributing_factors', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Immediate Action Taken</label>
          <textarea
            value={form.immediate_action || ''}
            onChange={(e) => update('immediate_action', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Outcome</label>
          <textarea
            value={form.outcome || ''}
            onChange={(e) => update('outcome', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Preventive Action</label>
          <textarea
            value={form.preventive_action || ''}
            onChange={(e) => update('preventive_action', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
          />
        </div>
        {isEdit && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              value={form.status || 'draft'}
              onChange={(e) => update('status', e.target.value as Incident['status'])}
              className="w-full px-3 py-2 border rounded-md border-slate-300"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
          <textarea
            value={form.notes || ''}
            onChange={(e) => update('notes', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border rounded-md border-slate-300"
          />
        </div>
        <div className="flex gap-3 pt-4">
          <button
            onClick={handleSaveDraft}
            disabled={saving}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            onClick={handleFinalize}
            disabled={saving}
            className="px-4 py-2 bg-healthcare-teal text-white rounded-md font-medium hover:bg-healthcare-tealDark disabled:opacity-50"
          >
            {form.status === 'draft' ? 'Finalize & Submit' : 'Update'}
          </button>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 text-slate-600 hover:text-slate-800"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

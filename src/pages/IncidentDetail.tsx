import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { incidentsApi } from '../services/api';
import { generateIncidentPdf } from '../lib/pdf-generator';
import type { Incident } from '../types';

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!id) return;
    incidentsApi
      .get(id)
      .then((r) => setIncident(r as Incident))
      .catch(() => setIncident(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleExportPdf = async () => {
    if (!incident) return;
    setExporting(true);
    try {
      const pdfBuffer = await generateIncidentPdf(incident);
      const filename = `incident-${incident.incident_code || incident.id.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.pdf`;
      let savedPath: string | null = null;
      if (window.electronAPI) {
        savedPath = await window.electronAPI.savePdfToFile(pdfBuffer, filename);
      } else {
        const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
      if (savedPath) {
        await incidentsApi.recordPdf(incident.id, savedPath);
      }
    } catch (e) {
      console.error('PDF export failed:', e);
    } finally {
      setExporting(false);
    }
  };

  const canEdit =
    user?.role === 'pharmacy_admin' ||
    (user?.id === incident?.reported_by_user_id && incident?.status === 'draft');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }
  if (!incident) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Incident not found.</p>
        <Link to="/incidents" className="text-healthcare-teal mt-2 inline-block">
          Back to list
        </Link>
      </div>
    );
  }

  const statusBadge = (s: string) => {
    const styles: Record<string, string> = {
      draft: 'bg-slate-100 text-slate-700',
      submitted: 'bg-blue-100 text-blue-800',
      under_review: 'bg-amber-100 text-amber-800',
      closed: 'bg-green-100 text-green-800',
      archived: 'bg-slate-200 text-slate-600',
    };
    return (
      <span className={`px-2 py-1 rounded text-sm font-medium ${styles[s] || 'bg-slate-100'}`}>
        {s}
      </span>
    );
  };

  const section = (label: string, value: string | undefined) => (
    <div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-slate-800">{value || '-'}</p>
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">
          Incident: {incident.incident_code || incident.id.slice(0, 8)}
        </h1>
        <div className="flex gap-2">
          <button
            onClick={handleExportPdf}
            disabled={exporting}
            className="px-4 py-2 bg-healthcare-teal text-white rounded-md font-medium hover:bg-healthcare-tealDark disabled:opacity-50"
          >
            {exporting ? 'Exporting...' : 'Export PDF'}
          </button>
          {canEdit && (
            <Link
              to={`/incidents/${id}/edit`}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md font-medium hover:bg-slate-50"
            >
              Edit
            </Link>
          )}
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 text-slate-600 hover:text-slate-800"
          >
            Back
          </button>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow border border-slate-100 p-6 space-y-6">
        <div className="flex items-center gap-2">
          {statusBadge(incident.status)}
          <span className="text-slate-500 capitalize">
            {incident.incident_level?.replace('_', ' ')}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {section('Date & Time', incident.incident_date ? new Date(incident.incident_date).toLocaleString() : undefined)}
          {section('Medication', incident.medication_name)}
          {section('DIN', incident.din)}
          {section('Strength', incident.strength)}
          {section('Dosage Form', incident.dosage_form)}
          {section('Incident Type', incident.incident_type)}
          {section('Reported by', (incident as { reporter_name?: string }).reporter_name)}
        </div>
        {section('Description', incident.description)}
        {section('Contributing Factors', incident.contributing_factors)}
        {section('Immediate Action Taken', incident.immediate_action)}
        {section('Outcome', incident.outcome)}
        {section('Preventive Action', incident.preventive_action)}
        {section('Notes', incident.notes)}
      </div>
    </div>
  );
}

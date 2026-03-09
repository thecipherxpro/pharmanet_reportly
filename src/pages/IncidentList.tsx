import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { incidentsApi } from '../services/api';
import type { Incident } from '../types';

export default function IncidentList() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetchIncidents = () => {
    setLoading(true);
    incidentsApi
      .list({ status: statusFilter || undefined, search: search || undefined })
      .then((r) => setIncidents(r as Incident[]))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchIncidents();
  }, [statusFilter, search]);

  const statusBadge = (s: string) => {
    const styles: Record<string, string> = {
      draft: 'bg-slate-100 text-slate-700',
      submitted: 'bg-blue-100 text-blue-800',
      under_review: 'bg-amber-100 text-amber-800',
      closed: 'bg-green-100 text-green-800',
      archived: 'bg-slate-200 text-slate-600',
    };
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${styles[s] || 'bg-slate-100'}`}>
        {s}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">Incidents</h1>
        <Link
          to="/incidents/new"
          className="px-4 py-2 bg-healthcare-teal text-white rounded-md font-medium hover:bg-healthcare-tealDark w-fit"
        >
          New Incident
        </Link>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-3 py-2 border rounded-md border-slate-300"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border rounded-md border-slate-300 w-full sm:w-40"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="closed">Closed</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <div className="bg-white rounded-lg shadow border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : incidents.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No incidents found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Code</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Medication</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Date</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Level</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((i) => (
                  <tr
                    key={i.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/incidents/${i.id}`}
                        className="text-healthcare-teal font-medium hover:underline"
                      >
                        {i.incident_code || i.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{i.medication_name || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(i.incident_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      {i.incident_level?.replace('_', ' ') || '-'}
                    </td>
                    <td className="px-4 py-3">{statusBadge(i.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

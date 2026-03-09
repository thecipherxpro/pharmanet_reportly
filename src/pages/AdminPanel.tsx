import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { incidentsApi } from '../services/api';
import type { Incident } from '../types';

export default function AdminPanel() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    incidentsApi
      .list()
      .then((r) => setIncidents(r as Incident[]))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  if (user?.role !== 'pharmacy_admin') {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold text-slate-800">Admin Panel</h1>
        <div className="mt-4 p-4 bg-amber-50 text-amber-800 rounded-md">
          You do not have permission to access the admin panel. Contact your pharmacy
          administrator.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Admin Panel</h1>
      <div className="bg-white rounded-lg shadow border border-slate-100 p-6">
        <h2 className="text-lg font-medium text-slate-800 mb-4">All Pharmacy Reports</h2>
        {loading ? (
          <p className="text-slate-500">Loading...</p>
        ) : incidents.length === 0 ? (
          <p className="text-slate-500">No incidents.</p>
        ) : (
          <div className="space-y-2">
            {incidents.map((i) => (
              <Link
                key={i.id}
                to={`/incidents/${i.id}`}
                className="flex items-center justify-between p-3 rounded border border-slate-100 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {i.incident_code || i.medication_name || i.id.slice(0, 8)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {new Date(i.incident_date).toLocaleDateString()} • {i.status}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-xs ${
                    i.status === 'closed' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {i.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

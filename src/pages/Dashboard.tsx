import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { incidentsApi } from '../services/api';

interface Stats {
  total: string;
  near_misses: string;
  drafts: string;
  this_month: string;
}

interface Recent {
  id: string;
  incident_code?: string;
  medication_name?: string;
  incident_date: string;
  status: string;
  incident_level: string;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([incidentsApi.stats(), incidentsApi.recent()])
      .then(([s, r]) => {
        setStats(s as Stats);
        setRecent(r as Recent[]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-slate-500">Loading dashboard...</div>
      </div>
    );
  }

  const cards = [
    { label: 'Total Incidents', value: stats?.total ?? '0', color: 'bg-blue-500' },
    { label: 'Near Misses', value: stats?.near_misses ?? '0', color: 'bg-amber-500' },
    { label: 'Open Drafts', value: stats?.drafts ?? '0', color: 'bg-slate-500' },
    { label: 'Reports This Month', value: stats?.this_month ?? '0', color: 'bg-healthcare-teal' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-lg shadow p-5 border border-slate-100">
            <p className="text-sm text-slate-500">{c.label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{c.value}</p>
            <div className={`h-1 w-12 rounded mt-2 ${c.color}`} />
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <Link
          to="/incidents/new"
          className="px-4 py-2 bg-healthcare-teal text-white rounded-md font-medium hover:bg-healthcare-tealDark"
        >
          New Incident Report
        </Link>
        <Link
          to="/incidents"
          className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md font-medium hover:bg-slate-50"
        >
          View All Incidents
        </Link>
        <Link
          to="/drafts"
          className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md font-medium hover:bg-slate-50"
        >
          View Drafts
        </Link>
      </div>
      <div className="bg-white rounded-lg shadow border border-slate-100 overflow-hidden">
        <h2 className="px-5 py-4 font-semibold text-slate-800 border-b border-slate-100">
          Recent Activity
        </h2>
        <div className="divide-y divide-slate-100">
          {recent.length === 0 ? (
            <p className="p-5 text-slate-500">No recent incidents.</p>
          ) : (
            recent.map((r) => (
              <Link
                key={r.id}
                to={`/incidents/${r.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {r.incident_code || r.medication_name || 'Unnamed incident'}
                  </p>
                  <p className="text-sm text-slate-500">
                    {new Date(r.incident_date).toLocaleDateString()} •{' '}
                    <span className="capitalize">{r.incident_level.replace('_', ' ')}</span>
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${
                    r.status === 'closed'
                      ? 'bg-green-100 text-green-800'
                      : r.status === 'draft'
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {r.status}
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

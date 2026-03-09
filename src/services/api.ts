const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

function getToken(): string | null {
  return localStorage.getItem('pharmanet_token');
}

export async function api<T>(
  endpoint: string,
  options: RequestInit & { parseJson?: boolean } = {}
): Promise<T> {
  const { parseJson = true, ...init } = options;
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${endpoint}`, { ...init, headers });
  } catch (err) {
    const msg = (err instanceof Error && err.message?.includes('fetch')) || (err instanceof TypeError)
      ? 'Cannot connect to API. Make sure the server is running (npm run server:dev).'
      : err instanceof Error ? err.message : 'Network error';
    throw new Error(msg);
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || err.details?.[0] || 'Request failed');
  }
  if (parseJson) return res.json();
  return res.text() as unknown as T;
}

export const authApi = {
  signup: (data: {
    full_name: string;
    pharmacy_name: string;
    address: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => api<{ token: string; user: unknown; pharmacy: unknown }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  login: (data: { email: string; password: string }) =>
    api<{ token: string; user: unknown }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  me: () => api<{ user: unknown; pharmacy: unknown }>('/api/auth/me'),
};

export const incidentsApi = {
  list: (params?: { status?: string; search?: string }) => {
    const q = new URLSearchParams(params as Record<string, string>).toString();
    return api<unknown[]>(`/api/incidents${q ? `?${q}` : ''}`);
  },
  get: (id: string) => api<unknown>(`/api/incidents/${id}`),
  create: (data: unknown) =>
    api<unknown>('/api/incidents', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: unknown) =>
    api<unknown>(`/api/incidents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    api<void>(`/api/incidents/${id}`, { method: 'DELETE', parseJson: false }),
  stats: () => api<{ total: string; near_misses: string; drafts: string; this_month: string }>('/api/incidents/stats'),
  recent: () => api<unknown[]>('/api/incidents/recent'),
  draftsList: () => api<unknown[]>('/api/incidents/drafts/list'),
  saveDraft: (data: { draft_data_json: unknown }) =>
    api<unknown>('/api/incidents/drafts', { method: 'POST', body: JSON.stringify(data) }),
  updateDraft: (id: string, data: { draft_data_json: unknown }) =>
    api<unknown>(`/api/incidents/drafts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDraft: (id: string) =>
    api<void>(`/api/incidents/drafts/${id}`, { method: 'DELETE', parseJson: false }),
};

export const pharmaciesApi = {
  get: () => api<unknown>('/api/pharmacies/me'),
  update: (data: { pharmacy_name: string; address: string }) =>
    api<unknown>('/api/pharmacies/me', { method: 'PUT', body: JSON.stringify(data) }),
};

export const exportsApi = {
  recordPdf: (incident_id: string, file_path?: string) =>
    api<{ id: string }>('/api/exports/pdf', {
      method: 'POST',
      body: JSON.stringify({ incident_id, file_path }),
    }),
};

export const medicationsApi = {
  search: (params: { q?: string; din?: string; limit?: number; status?: string }) => {
    const p = new URLSearchParams();
    if (params.q) p.set('q', params.q);
    if (params.din) p.set('din', params.din);
    if (params.limit) p.set('limit', String(params.limit));
    if (params.status) p.set('status', params.status);
    return api<import('../types').MedicationResult[]>(`/api/medications/search?${p}`);
  },
};

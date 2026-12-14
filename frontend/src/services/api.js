const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getPresets: () => request('/presets'),
  calculate: (payload) =>
    request('/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  calculateByDates: (payload) =>
    request('/dates-interest', { method: 'POST', body: JSON.stringify(payload) }),
  solveFocalDate: (payload) =>
    request('/focal-date', { method: 'POST', body: JSON.stringify(payload) }),
  verifyPropositions: (payload) =>
    request('/verify-equivalence', { method: 'POST', body: JSON.stringify(payload) }),
};

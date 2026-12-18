const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('stockscope_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),

  // Stocks
  getMarketOverview: () => request('/stocks/market-overview'),
  searchStocks: (q) => request(`/stocks/search?q=${encodeURIComponent(q)}`),
  getStockDetail: (symbol) => request(`/stocks/${encodeURIComponent(symbol)}`),
  getStockHistory: (symbol, period = '6mo') =>
    request(`/stocks/${encodeURIComponent(symbol)}/history?period=${encodeURIComponent(period)}`),
  screenStocks: (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) sp.set(k, v);
    });
    return request(`/stocks/screener?${sp.toString()}`);
  },
  compareStocks: (symbols, period = '6mo') =>
    request(`/stocks/compare?symbols=${encodeURIComponent(symbols.join(','))}&period=${period}`),

  // Watchlist
  getWatchlist: () => request('/watchlist'),
  addToWatchlist: (symbol, notes = '') =>
    request('/watchlist', { method: 'POST', body: JSON.stringify({ symbol, notes }) }),
  removeFromWatchlist: (symbol) =>
    request(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' }),

  // Alerts
  getAlerts: () => request('/alerts'),
  createAlert: (payload) =>
    request('/alerts', { method: 'POST', body: JSON.stringify(payload) }),
  checkAlerts: () => request('/alerts/check', { method: 'POST' }),
  deleteAlert: (id) => request(`/alerts/${id}`, { method: 'DELETE' }),

  // Reports
  getReports: () => request('/reports'),
  generateReport: (payload) =>
    request('/reports/generate', { method: 'POST', body: JSON.stringify(payload) }),
  deleteReport: (id) => request(`/reports/${id}`, { method: 'DELETE' }),
};

export function formatMarketCap(val) {
  if (!val) return '—';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${val.toLocaleString()}`;
}

export function formatNumber(val, digits = 2, prefix = '', suffix = '') {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  return `${prefix}${Number(val).toFixed(digits)}${suffix}`;
}

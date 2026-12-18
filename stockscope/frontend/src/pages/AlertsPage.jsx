import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BellPlus, RefreshCw, Trash2 } from 'lucide-react';
import { api, formatNumber } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AlertsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [alerts, setAlerts] = useState([]);
  const [symbol, setSymbol] = useState(searchParams.get('symbol') || '');
  const [condition, setCondition] = useState('ABOVE');
  const [targetPrice, setTargetPrice] = useState('');
  const [checkSummary, setCheckSummary] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const data = await api.getAlerts();
      setAlerts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadAlerts();
    else setLoading(false);
  }, [user]);

  if (!user) {
    return (
      <div className="card" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center', padding: 28 }}>
        <h3 style={{ marginBottom: 8 }}>Sign in to manage Price Alerts</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 18 }}>
          Set real-time price thresholds and evaluate them against live market quotes.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/auth')}>
          Sign In / Register
        </button>
      </div>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setCheckSummary('');
    try {
      await api.createAlert({
        symbol: symbol.trim().toUpperCase(),
        condition,
        target_price: parseFloat(targetPrice),
      });
      setSymbol('');
      setTargetPrice('');
      loadAlerts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheck = async () => {
    setError('');
    setCheckSummary('');
    try {
      const res = await api.checkAlerts();
      setCheckSummary(
        `Evaluated ${res.checked_count} active alert(s) against live market prices. Triggered: ${res.triggered_count}.`
      );
      loadAlerts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteAlert(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Price Alerts</h2>
          <p>Configure target price triggers and evaluate them against live market quotes</p>
        </div>
        <button className="btn btn-secondary" onClick={handleCheck}>
          <RefreshCw size={15} /> Check Live Prices
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ width: 150 }}
            placeholder="Ticker (e.g. AAPL)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            required
          />
          <select
            className="select"
            style={{ width: 170 }}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          >
            <option value="ABOVE">Price Above (≥)</option>
            <option value="BELOW">Price Below (≤)</option>
          </select>
          <input
            className="input"
            style={{ width: 170 }}
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Target Price ($)"
            value={targetPrice}
            onChange={(e) => setTargetPrice(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary">
            <BellPlus size={15} /> Create Alert
          </button>
        </form>
      </div>

      {checkSummary && <div className="alert-banner alert-success">{checkSummary}</div>}
      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Condition</th>
                <th>Target Price</th>
                <th>Status</th>
                <th>Triggered Price</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id}>
                  <td
                    className="mono"
                    style={{ fontWeight: 700, color: 'var(--accent)', cursor: 'pointer' }}
                    onClick={() => navigate(`/stock/${a.symbol}`)}
                  >
                    {a.symbol}
                  </td>
                  <td>{a.condition === 'ABOVE' ? 'Above (≥)' : 'Below (≤)'}</td>
                  <td className="mono">${formatNumber(a.target_price, 2)}</td>
                  <td>
                    {a.is_triggered ? (
                      <span className="badge badge-bullish">Triggered</span>
                    ) : a.is_active ? (
                      <span className="badge badge-info">Active</span>
                    ) : (
                      <span className="badge badge-neutral">Inactive</span>
                    )}
                  </td>
                  <td className="mono">{a.triggered_price ? `$${formatNumber(a.triggered_price, 2)}` : '—'}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    {new Date(a.created_at).toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && alerts.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No price alerts configured yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

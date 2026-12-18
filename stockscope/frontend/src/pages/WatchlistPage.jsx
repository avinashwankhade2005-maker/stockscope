import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { api, formatMarketCap, formatNumber } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function WatchlistPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [symbol, setSymbol] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWatchlist = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getWatchlist();
      setItems(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadWatchlist();
    else setLoading(false);
  }, [user]);

  if (!user) {
    return (
      <div className="card" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center', padding: 28 }}>
        <h3 style={{ marginBottom: 8 }}>Sign in to manage your Watchlist</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 18 }}>
          Save your favorite equities and track live prices in one place.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/auth')}>
          Sign In / Register
        </button>
      </div>
    );
  }

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!symbol.trim()) return;
    setError('');
    try {
      await api.addToWatchlist(symbol.trim().toUpperCase(), notes.trim());
      setSymbol('');
      setNotes('');
      loadWatchlist();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemove = async (sym) => {
    try {
      await api.removeFromWatchlist(sym);
      setItems((prev) => prev.filter((i) => i.symbol !== sym));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Watchlist Management</h2>
          <p>Track live market quotes and personal research notes for your saved tickers</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ width: 150 }}
            placeholder="Ticker (e.g. NVDA)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            required
          />
          <input
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="Optional thesis / notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={15} /> Add Stock
          </button>
        </form>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Company</th>
                <th>Price</th>
                <th>Day Change</th>
                <th>P/E</th>
                <th>Market Cap</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const q = item.quote;
                const isPos = (q?.change ?? 0) >= 0;
                return (
                  <tr key={item.id}>
                    <td
                      className="mono"
                      style={{ fontWeight: 700, color: 'var(--accent)', cursor: 'pointer' }}
                      onClick={() => navigate(`/stock/${item.symbol}`)}
                    >
                      {item.symbol}
                    </td>
                    <td>{q?.name || '—'}</td>
                    <td className="mono">{q ? `$${formatNumber(q.price, 2)}` : '—'}</td>
                    <td className={`mono ${isPos ? 'pos' : 'neg'}`}>
                      {q ? `${isPos ? '+' : ''}${formatNumber(q.change_percent, 2)}%` : '—'}
                    </td>
                    <td className="mono">{formatNumber(q?.pe_ratio, 2, '', 'x')}</td>
                    <td className="mono">{formatMarketCap(q?.market_cap)}</td>
                    <td style={{ color: 'var(--text-secondary)', maxWidth: 240 }}>{item.notes || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemove(item.symbol)}
                        title="Remove"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    Your watchlist is empty. Add a ticker symbol above.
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

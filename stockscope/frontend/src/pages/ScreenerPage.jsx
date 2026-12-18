import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, RotateCcw } from 'lucide-react';
import { api, formatMarketCap, formatNumber } from '../api/client';

const SECTORS = [
  'All',
  'Technology',
  'Financial Services',
  'Healthcare',
  'Consumer Cyclical',
  'Consumer Defensive',
  'Communication Services',
  'Energy',
];

export default function ScreenerPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    sector: 'All',
    min_pe: '',
    max_pe: '',
    min_roe: '',
    min_eps: '',
    min_market_cap_b: '',
  });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const runScreener = async (overrideFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.screenStocks(overrideFilters);
      setResults(data.results || []);
    } catch (err) {
      setError(err.message || 'Screener request failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runScreener();
  }, []);

  const handleReset = () => {
    const empty = { sector: 'All', min_pe: '', max_pe: '', min_roe: '', min_eps: '', min_market_cap_b: '' };
    setFilters(empty);
    runScreener(empty);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Stock Screener</h2>
          <p>Filter live US large-cap equities by valuation, profitability, and earnings metrics</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="grid-3" style={{ marginBottom: 14 }}>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Sector
            </label>
            <select
              className="select"
              value={filters.sector}
              onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
            >
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Min P/E Ratio
            </label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 10"
              value={filters.min_pe}
              onChange={(e) => setFilters({ ...filters, min_pe: e.target.value })}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Max P/E Ratio
            </label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 35"
              value={filters.max_pe}
              onChange={(e) => setFilters({ ...filters, max_pe: e.target.value })}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Min ROE (%)
            </label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 15"
              value={filters.min_roe}
              onChange={(e) => setFilters({ ...filters, min_roe: e.target.value })}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Min EPS ($)
            </label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 3"
              value={filters.min_eps}
              onChange={(e) => setFilters({ ...filters, min_eps: e.target.value })}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Min Market Cap ($B)
            </label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 100"
              value={filters.min_market_cap_b}
              onChange={(e) => setFilters({ ...filters, min_market_cap_b: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={() => runScreener()} disabled={loading}>
            <Filter size={15} /> {loading ? 'Scanning Live Market...' : 'Apply Filters'}
          </button>
          <button className="btn btn-secondary" onClick={handleReset} disabled={loading}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Matching Equities ({results.length})</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Company</th>
                <th>Sector</th>
                <th>Price</th>
                <th>Day %</th>
                <th>P/E</th>
                <th>ROE</th>
                <th>EPS</th>
                <th>Margin</th>
                <th>Market Cap</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.symbol} className="clickable-row" onClick={() => navigate(`/stock/${r.symbol}`)}>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    {r.symbol}
                  </td>
                  <td>{r.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{r.sector}</td>
                  <td className="mono">${formatNumber(r.price, 2)}</td>
                  <td className={`mono ${r.change_percent >= 0 ? 'pos' : 'neg'}`}>
                    {r.change_percent >= 0 ? '+' : ''}
                    {formatNumber(r.change_percent, 2)}%
                  </td>
                  <td className="mono">{formatNumber(r.pe_ratio, 2, '', 'x')}</td>
                  <td className="mono">{formatNumber(r.roe, 2, '', '%')}</td>
                  <td className="mono">{formatNumber(r.eps, 2, '$')}</td>
                  <td className="mono">{formatNumber(r.profit_margin, 2, '', '%')}</td>
                  <td className="mono">{formatMarketCap(r.market_cap)}</td>
                </tr>
              ))}
              {!loading && results.length === 0 && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No stocks match the selected criteria.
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

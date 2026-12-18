import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { api, formatMarketCap, formatNumber } from '../api/client';
import MetricCard from '../components/MetricCard';
import StockChart from '../components/StockChart';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState({ indices: [], featured: [] });
  const [selectedSymbol, setSelectedSymbol] = useState('AAPL');
  const [chartHistory, setChartHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, hist] = await Promise.all([
        api.getMarketOverview(),
        api.getStockHistory(selectedSymbol, '6mo'),
      ]);
      setOverview(ov);
      setChartHistory(hist.series || []);
    } catch (err) {
      setError(err.message || 'Unable to load live market overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    api
      .getStockHistory(selectedSymbol, '6mo')
      .then((h) => setChartHistory(h.series || []))
      .catch(() => {});
  }, [selectedSymbol]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Market Overview</h2>
          <p>Live equity indices, large-cap movers, and real-time technical price action</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh Live Feed'}
        </button>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="grid-4" style={{ marginBottom: 20 }}>
        {overview.indices.map((idx) => {
          const isPos = idx.change >= 0;
          return (
            <MetricCard
              key={idx.symbol}
              label={idx.name}
              value={formatNumber(idx.price, 2)}
              sub={`${isPos ? '+' : ''}${formatNumber(idx.change, 2)} (${isPos ? '+' : ''}${formatNumber(
                idx.change_percent,
                2
              )}%)`}
              positive={isPos}
            />
          );
        })}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <span className="card-title">{selectedSymbol} — 6M Price & Moving Averages</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="pill-group">
              {['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'TSLA'].map((sym) => (
                <button
                  key={sym}
                  className={`pill-btn ${selectedSymbol === sym ? 'active' : ''}`}
                  onClick={() => setSelectedSymbol(sym)}
                >
                  {sym}
                </button>
              ))}
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate(`/stock/${selectedSymbol}`)}
            >
              Full Analysis <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
        <StockChart symbol={selectedSymbol} series={chartHistory} />
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Featured Large-Cap Equities (Live)</span>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/screener')}>
            Open Screener
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Company</th>
                <th>Sector</th>
                <th>Price</th>
                <th>Day Change</th>
                <th>Trailing P/E</th>
                <th>Market Cap</th>
              </tr>
            </thead>
            <tbody>
              {overview.featured.map((row) => {
                const isPos = row.change >= 0;
                return (
                  <tr
                    key={row.symbol}
                    className="clickable-row"
                    onClick={() => navigate(`/stock/${row.symbol}`)}
                  >
                    <td className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      {row.symbol}
                    </td>
                    <td>{row.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{row.sector}</td>
                    <td className="mono">${formatNumber(row.price, 2)}</td>
                    <td className={`mono ${isPos ? 'pos' : 'neg'}`}>
                      {isPos ? '+' : ''}
                      {formatNumber(row.change, 2)} ({isPos ? '+' : ''}
                      {formatNumber(row.change_percent, 2)}%)
                    </td>
                    <td className="mono">{formatNumber(row.pe_ratio, 2, '', 'x')}</td>
                    <td className="mono">{formatMarketCap(row.market_cap)}</td>
                  </tr>
                );
              })}
              {!loading && overview.featured.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    No market data loaded yet.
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

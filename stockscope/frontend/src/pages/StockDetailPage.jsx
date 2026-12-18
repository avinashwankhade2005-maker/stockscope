import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bell, Bookmark, FileText } from 'lucide-react';
import { api, formatMarketCap, formatNumber } from '../api/client';
import { useAuth } from '../context/AuthContext';
import IndicatorCharts from '../components/IndicatorCharts';
import MetricCard from '../components/MetricCard';
import StockChart from '../components/StockChart';

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y'];

export default function StockDetailPage() {
  const { symbol = 'AAPL' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [period, setPeriod] = useState('6mo');
  const [quote, setQuote] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActionMsg('');

    Promise.all([api.getStockDetail(symbol), api.getStockHistory(symbol, period)])
      .then(([q, h]) => {
        if (!active) return;
        setQuote(q);
        setHistory(h);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || `Failed to load ${symbol}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [symbol, period]);

  const handleAddWatchlist = async () => {
    if (!user) return navigate('/auth');
    try {
      await api.addToWatchlist(quote.symbol);
      setActionMsg(`${quote.symbol} added to your Watchlist.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerateReport = async () => {
    if (!user) return navigate('/auth');
    try {
      setActionMsg(`Generating equity research report for ${quote.symbol}...`);
      await api.generateReport({ symbol: quote.symbol });
      navigate('/reports');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading && !quote) {
    return <div className="card">Loading live market data for {symbol}...</div>;
  }

  if (error && !quote) {
    return <div className="alert-banner alert-error">{error}</div>;
  }

  if (!quote) return null;

  const isPos = quote.change >= 0;
  const f = quote.fundamentals || {};
  const latest = history?.latest || {};
  const signals = history?.signals || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 className="mono" style={{ fontSize: '1.7rem' }}>
              {quote.symbol}
            </h2>
            <span style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>{quote.name}</span>
            <span className="badge badge-info">{quote.sector}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 6 }}>
            <span className="mono" style={{ fontSize: '1.9rem', fontWeight: 700 }}>
              ${formatNumber(quote.price, 2)}
            </span>
            <span className={`mono ${isPos ? 'pos' : 'neg'}`} style={{ fontSize: '1rem', fontWeight: 600 }}>
              {isPos ? '+' : ''}
              {formatNumber(quote.change, 2)} ({isPos ? '+' : ''}
              {formatNumber(quote.change_percent, 2)}%)
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {quote.exchange} · {quote.currency}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleAddWatchlist}>
            <Bookmark size={15} /> Add to Watchlist
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => navigate(`/alerts?symbol=${encodeURIComponent(quote.symbol)}`)}
          >
            <Bell size={15} /> Set Price Alert
          </button>
          <button className="btn btn-primary" onClick={handleGenerateReport}>
            <FileText size={15} /> Generate Research Report
          </button>
        </div>
      </div>

      {actionMsg && <div className="alert-banner alert-success">{actionMsg}</div>}
      {error && <div className="alert-banner alert-error">{error}</div>}

      {/* Main Price & SMA Chart */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Price Action & Simple Moving Averages (SMA 20 / 50 / 200)</span>
          <div className="pill-group">
            {PERIODS.map((p) => (
              <button
                key={p}
                className={`pill-btn ${period === p ? 'active' : ''}`}
                onClick={() => setPeriod(p)}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <StockChart symbol={quote.symbol} series={history?.series || []} />
      </div>

      {/* Technical Signals Summary */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Technical Signals & Indicator Snapshot</span>
          <div className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            SMA20: ${formatNumber(latest.sma20, 2)} | SMA50: ${formatNumber(latest.sma50, 2)} | SMA200: $
            {formatNumber(latest.sma200, 2)}
          </div>
        </div>
        <div className="grid-4">
          {signals.map((s) => (
            <div
              key={s.indicator}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: 9,
                padding: 12,
              }}
            >
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.indicator}</div>
              <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  className={`badge ${
                    s.bias === 'bullish'
                      ? 'badge-bullish'
                      : s.bias === 'bearish'
                      ? 'badge-bearish'
                      : 'badge-neutral'
                  }`}
                >
                  {s.status}
                </span>
                <span className="mono" style={{ fontSize: '0.86rem' }}>
                  {s.value}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RSI & MACD Plotly Charts */}
      <div style={{ marginBottom: 20 }}>
        <IndicatorCharts series={history?.series || []} />
      </div>

      {/* Fundamental Analysis Grid */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Fundamental Analysis</span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            52W Range: ${formatNumber(quote.fifty_two_week_low, 2)} – ${formatNumber(quote.fifty_two_week_high, 2)}
          </span>
        </div>
        <div className="grid-4">
          <MetricCard label="Trailing P/E" value={formatNumber(f.pe_ratio, 2, '', 'x')} />
          <MetricCard label="Forward P/E" value={formatNumber(f.forward_pe, 2, '', 'x')} />
          <MetricCard label="Return on Equity (ROE)" value={formatNumber(f.roe, 2, '', '%')} />
          <MetricCard label="Trailing EPS" value={formatNumber(f.eps, 2, '$')} />
          <MetricCard label="Market Cap" value={formatMarketCap(quote.market_cap)} />
          <MetricCard label="Profit Margin" value={formatNumber(f.profit_margin, 2, '', '%')} />
          <MetricCard label="Revenue Growth" value={formatNumber(f.revenue_growth, 2, '', '%')} />
          <MetricCard label="Debt / Equity" value={formatNumber(f.debt_to_equity, 2)} />
        </div>
      </div>

      {quote.summary && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Company Profile — {quote.industry}</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65 }}>{quote.summary}</p>
        </div>
      )}
    </div>
  );
}

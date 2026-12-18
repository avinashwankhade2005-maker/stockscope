import { useEffect, useState } from 'react';
import { GitCompare } from 'lucide-react';
import { api, formatMarketCap, formatNumber } from '../api/client';
import Plot from '../components/PlotlyChart';

const COLORS = ['#38bdf8', '#10b981', '#f59e0b', '#a855f7', '#ec4899'];

export default function ComparePage() {
  const [symbolsInput, setSymbolsInput] = useState('AAPL, MSFT, NVDA');
  const [period, setPeriod] = useState('6mo');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runCompare = async (syms = symbolsInput, per = period) => {
    const list = syms
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (list.length < 2) {
      setError('Enter at least 2 comma-separated ticker symbols (e.g. AAPL, MSFT).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.compareStocks(list, per);
      setData(res);
    } catch (err) {
      setError(err.message || 'Comparison failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runCompare();
  }, []);

  const traces = data
    ? Object.entries(data.performance || {}).map(([sym, pts], idx) => ({
        type: 'scatter',
        mode: 'lines',
        name: sym,
        x: pts.map((p) => p.date),
        y: pts.map((p) => p.return_pct),
        line: { color: COLORS[idx % COLORS.length], width: 2.2 },
      }))
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Company Comparison</h2>
          <p>Side-by-side normalized return performance, valuation multiples, and technicals</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 240 }}
            value={symbolsInput}
            onChange={(e) => setSymbolsInput(e.target.value)}
            placeholder="Comma-separated symbols (up to 5): AAPL, MSFT, NVDA"
          />
          <select
            className="select"
            style={{ width: 130 }}
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              runCompare(symbolsInput, e.target.value);
            }}
          >
            <option value="1mo">1 Month</option>
            <option value="3mo">3 Months</option>
            <option value="6mo">6 Months</option>
            <option value="1y">1 Year</option>
            <option value="2y">2 Years</option>
          </select>
          <button className="btn btn-primary" onClick={() => runCompare()} disabled={loading}>
            <GitCompare size={15} /> {loading ? 'Comparing...' : 'Compare'}
          </button>
        </div>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {data && (
        <>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <span className="card-title">Normalized Cumulative Return (%)</span>
            </div>
            <Plot
              data={traces}
              layout={{
                autosize: true,
                height: 360,
                margin: { l: 50, r: 20, t: 15, b: 35 },
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                font: { color: '#94a3b8', size: 11 },
                xaxis: { gridcolor: '#1f2a44' },
                yaxis: { gridcolor: '#1f2a44', ticksuffix: '%' },
                legend: { orientation: 'h', y: 1.1, x: 0 },
                hovermode: 'x unified',
              }}
              config={{ responsive: true, displaylogo: false }}
              style={{ width: '100%' }}
            />
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Fundamental & Technical Matrix</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Metric</th>
                    {data.companies.map((c) => (
                      <th key={c.symbol} className="mono" style={{ color: 'var(--accent)' }}>
                        {c.symbol}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Company</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol}>{c.name}</td>
                    ))}
                  </tr>
                  <tr>
                    <td>Price</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        ${formatNumber(c.price, 2)}{' '}
                        <span className={c.change_percent >= 0 ? 'pos' : 'neg'}>
                          ({c.change_percent >= 0 ? '+' : ''}
                          {formatNumber(c.change_percent, 2)}%)
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>Market Cap</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatMarketCap(c.market_cap)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>Trailing P/E</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.fundamentals.pe_ratio, 2, '', 'x')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>Forward P/E</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.fundamentals.forward_pe, 2, '', 'x')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>ROE (%)</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.fundamentals.roe, 2, '', '%')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>Trailing EPS</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.fundamentals.eps, 2, '$')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>Profit Margin</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.fundamentals.profit_margin, 2, '', '%')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>RSI (14)</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.latest_technicals?.rsi14, 2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td>SMA 50</td>
                    {data.companies.map((c) => (
                      <td key={c.symbol} className="mono">
                        {formatNumber(c.latest_technicals?.sma50, 2, '$')}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

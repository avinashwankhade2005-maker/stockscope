import { useState } from 'react';
import Plot from './PlotlyChart';

export default function StockChart({ symbol, series = [] }) {
  const [chartType, setChartType] = useState('candlestick');
  const [showSma20, setShowSma20] = useState(true);
  const [showSma50, setShowSma50] = useState(true);
  const [showSma200, setShowSma200] = useState(false);

  if (!series.length) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No price history available.</div>;
  }

  const dates = series.map((d) => d.date);
  const closes = series.map((d) => d.close);

  const traces = [];

  if (chartType === 'candlestick') {
    traces.push({
      type: 'candlestick',
      x: dates,
      open: series.map((d) => d.open),
      high: series.map((d) => d.high),
      low: series.map((d) => d.low),
      close: closes,
      name: symbol,
      increasing: { line: { color: '#10b981' } },
      decreasing: { line: { color: '#ef4444' } },
      yaxis: 'y',
    });
  } else {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      x: dates,
      y: closes,
      name: `${symbol} Close`,
      line: { color: '#38bdf8', width: 2 },
      fill: 'tozeroy',
      fillcolor: 'rgba(56, 189, 248, 0.08)',
      yaxis: 'y',
    });
  }

  if (showSma20) {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      x: dates,
      y: series.map((d) => d.sma20),
      name: 'SMA 20',
      line: { color: '#f59e0b', width: 1.4 },
      yaxis: 'y',
    });
  }
  if (showSma50) {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      x: dates,
      y: series.map((d) => d.sma50),
      name: 'SMA 50',
      line: { color: '#a855f7', width: 1.4 },
      yaxis: 'y',
    });
  }
  if (showSma200) {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      x: dates,
      y: series.map((d) => d.sma200),
      name: 'SMA 200',
      line: { color: '#ec4899', width: 1.5, dash: 'dot' },
      yaxis: 'y',
    });
  }

  traces.push({
    type: 'bar',
    x: dates,
    y: series.map((d) => d.volume),
    name: 'Volume',
    marker: {
      color: series.map((d) =>
        d.close >= d.open ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'
      ),
    },
    yaxis: 'y2',
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div className="pill-group">
          <button
            className={`pill-btn ${chartType === 'candlestick' ? 'active' : ''}`}
            onClick={() => setChartType('candlestick')}
          >
            Candlestick
          </button>
          <button
            className={`pill-btn ${chartType === 'line' ? 'active' : ''}`}
            onClick={() => setChartType('line')}
          >
            Area Line
          </button>
        </div>

        <div style={{ display: 'flex', gap: 14, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
            <input type="checkbox" checked={showSma20} onChange={(e) => setShowSma20(e.target.checked)} />
            <span style={{ color: '#f59e0b' }}>SMA 20</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
            <input type="checkbox" checked={showSma50} onChange={(e) => setShowSma50(e.target.checked)} />
            <span style={{ color: '#a855f7' }}>SMA 50</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
            <input type="checkbox" checked={showSma200} onChange={(e) => setShowSma200(e.target.checked)} />
            <span style={{ color: '#ec4899' }}>SMA 200</span>
          </label>
        </div>
      </div>

      <Plot
        data={traces}
        layout={{
          autosize: true,
          height: 430,
          margin: { l: 55, r: 20, t: 15, b: 35 },
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: '#94a3b8', family: 'Inter, sans-serif', size: 11 },
          xaxis: {
            rangeslider: { visible: false },
            gridcolor: '#1f2a44',
            showgrid: true,
          },
          yaxis: {
            domain: [0.24, 1],
            gridcolor: '#1f2a44',
            tickprefix: '$',
          },
          yaxis2: {
            domain: [0, 0.18],
            gridcolor: '#1f2a44',
            showticklabels: false,
          },
          legend: {
            orientation: 'h',
            y: 1.07,
            x: 0,
            font: { size: 11 },
          },
          hovermode: 'x unified',
        }}
        config={{ responsive: true, displaylogo: false }}
        style={{ width: '100%' }}
      />
    </div>
  );
}

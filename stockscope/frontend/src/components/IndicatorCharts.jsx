import Plot from './PlotlyChart';

export default function IndicatorCharts({ series = [] }) {
  if (!series.length) return null;

  const dates = series.map((d) => d.date);

  return (
    <div className="grid-2">
      <div className="card">
        <div className="card-header">
          <span className="card-title">RSI (14) — Momentum Oscillator</span>
          <span className="badge badge-info">70 Overbought / 30 Oversold</span>
        </div>
        <Plot
          data={[
            {
              type: 'scatter',
              mode: 'lines',
              x: dates,
              y: series.map((d) => d.rsi14),
              name: 'RSI 14',
              line: { color: '#38bdf8', width: 2 },
            },
          ]}
          layout={{
            autosize: true,
            height: 250,
            margin: { l: 42, r: 16, t: 10, b: 30 },
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            font: { color: '#94a3b8', size: 11 },
            xaxis: { gridcolor: '#1f2a44' },
            yaxis: { range: [0, 100], gridcolor: '#1f2a44' },
            shapes: [
              {
                type: 'line',
                xref: 'paper',
                x0: 0,
                x1: 1,
                y0: 70,
                y1: 70,
                line: { color: '#ef4444', width: 1, dash: 'dash' },
              },
              {
                type: 'line',
                xref: 'paper',
                x0: 0,
                x1: 1,
                y0: 30,
                y1: 30,
                line: { color: '#10b981', width: 1, dash: 'dash' },
              },
            ],
            hovermode: 'x unified',
          }}
          config={{ responsive: true, displaylogo: false }}
          style={{ width: '100%' }}
        />
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">MACD (12, 26, 9)</span>
          <span className="badge badge-info">Trend & Crossover</span>
        </div>
        <Plot
          data={[
            {
              type: 'bar',
              x: dates,
              y: series.map((d) => d.macd_hist),
              name: 'Histogram',
              marker: {
                color: series.map((d) =>
                  (d.macd_hist ?? 0) >= 0 ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)'
                ),
              },
            },
            {
              type: 'scatter',
              mode: 'lines',
              x: dates,
              y: series.map((d) => d.macd),
              name: 'MACD',
              line: { color: '#38bdf8', width: 1.8 },
            },
            {
              type: 'scatter',
              mode: 'lines',
              x: dates,
              y: series.map((d) => d.macd_signal),
              name: 'Signal',
              line: { color: '#f59e0b', width: 1.6 },
            },
          ]}
          layout={{
            autosize: true,
            height: 250,
            margin: { l: 45, r: 16, t: 10, b: 30 },
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            font: { color: '#94a3b8', size: 11 },
            xaxis: { gridcolor: '#1f2a44' },
            yaxis: { gridcolor: '#1f2a44' },
            legend: { orientation: 'h', y: 1.12, x: 0, font: { size: 10 } },
            hovermode: 'x unified',
          }}
          config={{ responsive: true, displaylogo: false }}
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}

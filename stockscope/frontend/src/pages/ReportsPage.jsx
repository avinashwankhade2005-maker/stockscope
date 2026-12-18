import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FilePlus2, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ReportsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [symbol, setSymbol] = useState('');
  const [notes, setNotes] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadReports = async () => {
    try {
      const data = await api.getReports();
      setReports(data);
      if (data.length && !selected) setSelected(data[0]);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (user) loadReports();
  }, [user]);

  if (!user) {
    return (
      <div className="card" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center', padding: 28 }}>
        <h3 style={{ marginBottom: 8 }}>Sign in to generate Research Reports</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 18 }}>
          Create institutional equity research reports from live valuation and technical data.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/auth')}>
          Sign In / Register
        </button>
      </div>
    );
  }

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!symbol.trim()) return;
    setGenerating(true);
    setError('');
    try {
      const created = await api.generateReport({
        symbol: symbol.trim().toUpperCase(),
        analyst_notes: notes.trim() || undefined,
      });
      setReports((prev) => [created, ...prev]);
      setSelected(created);
      setSymbol('');
      setNotes('');
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteReport(id);
      const remaining = reports.filter((r) => r.id !== id);
      setReports(remaining);
      if (selected?.id === id) setSelected(remaining[0] || null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownload = (report) => {
    const blob = new Blob([report.content_markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.symbol}_research_report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Research Report Generation</h2>
          <p>Synthesize live fundamentals, technical indicators, and analyst notes into structured equity reports</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ width: 170 }}
              placeholder="Ticker (e.g. MSFT)"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              required
            />
            <input
              className="input"
              style={{ flex: 1, minWidth: 240 }}
              placeholder="Optional analyst commentary to include in report..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={generating}>
              <FilePlus2 size={15} /> {generating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </form>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="grid-3" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Saved Reports ({reports.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {reports.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelected(r)}
                style={{
                  padding: 12,
                  borderRadius: 9,
                  cursor: 'pointer',
                  border:
                    selected?.id === r.id ? '1px solid var(--accent)' : '1px solid var(--border-color)',
                  background: selected?.id === r.id ? 'rgba(56, 189, 248, 0.08)' : 'var(--bg-primary)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    {r.symbol}
                  </span>
                  <span
                    className={`badge ${
                      r.rating === 'BUY'
                        ? 'badge-bullish'
                        : r.rating === 'SELL'
                        ? 'badge-bearish'
                        : 'badge-neutral'
                    }`}
                  >
                    {r.rating}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {new Date(r.created_at).toLocaleString()}
                </div>
              </div>
            ))}
            {reports.length === 0 && (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', padding: 12 }}>
                No reports generated yet.
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ gridColumn: 'span 2' }}>
          {selected ? (
            <>
              <div className="card-header">
                <div>
                  <span className="card-title">{selected.title}</span>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {selected.summary}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleDownload(selected)}>
                    <Download size={14} /> Download .md
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(selected.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <pre className="report-body">{selected.content_markdown}</pre>
            </>
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Select or generate a research report to view it here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MetricCard({ label, value, sub, positive }) {
  const subColor =
    positive === true ? 'var(--bullish)' : positive === false ? 'var(--bearish)' : 'var(--text-secondary)';

  return (
    <div className="card" style={{ padding: '14px 16px' }}>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 4 }}>
        {value}
      </div>
      {sub !== undefined && sub !== null && (
        <div className="mono" style={{ fontSize: '0.8rem', color: subColor, marginTop: 3 }}>
          {sub}
        </div>
      )}
    </div>
  );
}

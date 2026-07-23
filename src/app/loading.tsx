export default function Loading() {
  return <div className="page"><div className="metric-grid">{Array.from({ length: 4 }, (_, index) => <div key={index} className="card metric-card" style={{ minHeight: 112, opacity: 0.65 }} />)}</div><div className="card" style={{ minHeight: 360, opacity: 0.65 }} /></div>;
}

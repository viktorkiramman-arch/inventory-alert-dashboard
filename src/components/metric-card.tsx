export function MetricCard({ label, value, note }: { label: string; value: string | number; note: string }) {
  return <section className="card metric-card"><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></section>;
}

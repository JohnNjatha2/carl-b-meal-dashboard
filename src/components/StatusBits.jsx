export function StatusBadge({ status }) {
  const icon = {
    good: '●',
    warn: '▲',
    bad: '■',
    none: '○',
  }[status.level] || '○'

  return (
    <span className={`status-pill ${status.level}`}>
      <span aria-hidden="true">{icon}</span>
      {status.label}
    </span>
  )
}

export function ProgressBar({ pct }) {
  const value = pct === null || pct === undefined ? 0 : Math.min(100, Math.max(0, pct))
  return (
    <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-fill" style={{ width: `${value}%` }} />
    </div>
  )
}

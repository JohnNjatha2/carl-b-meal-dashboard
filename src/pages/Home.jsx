import { Link } from 'react-router-dom'
import { useLogframe } from '../hooks/useLogframe'
import { StatusBadge } from '../components/StatusBits'
import { REPORTING_PERIOD_DAYS } from '../lib/projectDates'

export default function Home() {
  const { loading, error, resultAreas, indicators } = useLogframe()

  if (loading) return <p>Loading dashboard…</p>
  if (error) return <p className="error-text">Could not load the dashboard: {error}</p>

  const attentionItems = buildAttentionList(indicators)

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Are we on track?</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        Status by result area, based on progress against pace-adjusted targets.
      </p>

      <div className="ra-card-grid">
        {resultAreas.map((ra) => (
          <Link key={ra.id} to={`/indicators?ra=${ra.id}`} className="ra-card">
            <div className={`card ${ra.status.level}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <strong style={{ fontSize: '0.98rem' }}>{ra.name}</strong>
              </div>
              <div style={{ marginTop: 10 }}>
                <StatusBadge status={ra.status} />
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--status-none)', marginTop: 8 }}>
                {ra.indicators.length} indicator{ra.indicators.length === 1 ? '' : 's'}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title">Needs attention</h2>
      <div className="card">
        {attentionItems.length === 0 ? (
          <p className="placeholder-note" style={{ margin: 0 }}>Nothing needs attention right now.</p>
        ) : (
          attentionItems.map((item) => (
            <Link key={item.indicator.id} to={`/indicators/${item.indicator.id}`} className="attention-item">
              <div>
                <div style={{ fontWeight: 600 }}>{item.indicator.name}</div>
                <div className="reason">{item.reason}</div>
              </div>
              <StatusBadge status={item.indicator.status} />
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

function buildAttentionList(indicators) {
  const now = new Date()
  const staleCutoff = new Date(now.getTime() - REPORTING_PERIOD_DAYS * 24 * 60 * 60 * 1000)

  const items = []
  for (const ind of indicators) {
    if (ind.entryCount === 0) continue // "no data yet" already visible via the grey card/status

    const lastEntryDate = ind.lastEntryDate ? new Date(ind.lastEntryDate) : null
    const isStale = !lastEntryDate || lastEntryDate < staleCutoff
    const isBehind = ind.status.level === 'bad'

    if (isStale) {
      items.push({ indicator: ind, reason: `No new entry in the last ${REPORTING_PERIOD_DAYS} days` })
    } else if (isBehind) {
      items.push({ indicator: ind, reason: 'Significantly behind its pace-adjusted target' })
    }
  }

  return items.sort((a, b) => (a.indicator.status.pct ?? 0) - (b.indicator.status.pct ?? 0))
}

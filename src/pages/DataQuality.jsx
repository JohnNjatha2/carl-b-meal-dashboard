import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLogframe } from '../hooks/useLogframe'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import { REPORTING_PERIOD_DAYS, UNVERIFIED_ALERT_DAYS } from '../lib/projectDates'

export default function DataQuality() {
  const { role } = useAuth()
  const { loading, error, resultAreas, indicators } = useLogframe()

  const [unverified, setUnverified] = useState([])
  const [unverifiedLoading, setUnverifiedLoading] = useState(true)
  const [unverifiedError, setUnverifiedError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadUnverified() {
      setUnverifiedLoading(true)
      const cutoff = new Date(Date.now() - UNVERIFIED_ALERT_DAYS * 24 * 60 * 60 * 1000).toISOString()
      const { data, error } = await supabase
        .from('entries')
        .select('id, indicator_id, entry_date, created_at, farmer_group, location, submitted_by_profile:submitted_by(full_name, email)')
        .eq('verified', false)
        .lte('created_at', cutoff)
        .order('created_at', { ascending: true })
      if (cancelled) return
      if (error) setUnverifiedError(error.message)
      else setUnverified(data || [])
      setUnverifiedLoading(false)
    }
    loadUnverified()
    return () => { cancelled = true }
  }, [])

  if (role !== 'project_staff') {
    return (
      <div>
        <h1 style={{ marginBottom: 4 }}>Data Quality</h1>
        <p className="placeholder-note">This summary is for MEAL staff.</p>
      </div>
    )
  }

  if (loading) return <p>Loading…</p>
  if (error) return <p className="error-text">Could not load data: {error}</p>

  const staleIndicators = indicators
    .filter((ind) => {
      if (ind.entryCount === 0) return true
      const cutoff = Date.now() - REPORTING_PERIOD_DAYS * 24 * 60 * 60 * 1000
      return !ind.lastEntryDate || new Date(ind.lastEntryDate).getTime() < cutoff
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Data Quality</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        A quick check for gaps that need MEAL follow-up.
      </p>

      <h2 className="section-title">No new entry in the current reporting period</h2>
      <div className="card" style={{ marginBottom: 20 }}>
        {staleIndicators.length === 0 ? (
          <p className="placeholder-note" style={{ margin: 0 }}>Every indicator has a recent entry.</p>
        ) : (
          staleIndicators.map((ind) => {
            const ra = resultAreas.find((r) => r.id === ind.resultAreaId)
            return (
              <Link key={ind.id} to={`/indicators/${ind.id}`} className="dq-list-item">
                <span>{ind.name}</span>
                <span className="meta">
                  {ra?.name || '—'} &middot; {ind.entryCount === 0 ? 'No entries yet' : `Last entry ${formatDate(ind.lastEntryDate)}`}
                </span>
              </Link>
            )
          })
        )}
      </div>

      <h2 className="section-title">Entries unverified for {UNVERIFIED_ALERT_DAYS}+ days</h2>
      <div className="card">
        {unverifiedLoading && <p className="placeholder-note" style={{ margin: 0 }}>Loading…</p>}
        {unverifiedError && <p className="error-text">{unverifiedError}</p>}
        {!unverifiedLoading && unverified.length === 0 && (
          <p className="placeholder-note" style={{ margin: 0 }}>Nothing waiting on verification.</p>
        )}
        {unverified.map((e) => {
          const indicator = indicators.find((i) => i.id === e.indicator_id)
          return (
            <Link key={e.id} to={`/indicators/${e.indicator_id}`} className="dq-list-item">
              <span>{indicator?.name || 'Indicator'}</span>
              <span className="meta">
                {e.farmer_group || e.location || '—'} &middot; logged by {e.submitted_by_profile?.full_name || e.submitted_by_profile?.email || 'Unknown'} on {formatDate(e.created_at)}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

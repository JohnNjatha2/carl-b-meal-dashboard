import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLogframe } from '../hooks/useLogframe'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const STATUS_OPTIONS = ['Not started', 'In Progress', 'Completed']

export default function Activities() {
  const { loading, error, resultAreas, outputs, indicators, activityIndicators, refetch } = useLogframe()
  const { role } = useAuth()
  const [savingId, setSavingId] = useState(null)

  const canEditStatus = role === 'project_staff' || role === 'field_staff'

  async function handleStatusChange(activityId, newStatus) {
    setSavingId(activityId)
    await supabase.from('activities').update({ status: newStatus }).eq('id', activityId)
    setSavingId(null)
    refetch()
  }

  if (loading) return <p>Loading activities…</p>
  if (error) return <p className="error-text">Could not load activities: {error}</p>

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Activity Tracker</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        Status and planned quarter for each activity, grouped by result area.
      </p>

      {resultAreas.map((ra) => (
        ra.activities.length > 0 && (
          <div key={ra.id}>
            <div className="ra-group-header">{ra.name}</div>
            <div className="card" style={{ marginBottom: 18 }}>
              {ra.activities.map((activity) => {
                const output = outputs.find((o) => o.id === activity.output_id)
                const relatedIndicatorIds = activityIndicators
                  .filter((link) => link.activity_id === activity.id)
                  .map((link) => link.indicator_id)
                const relatedIndicators = indicators.filter((i) => relatedIndicatorIds.includes(i.id))

                return (
                  <div key={activity.id} className="activity-row">
                    <div>
                      <div className="name">{activity.name}</div>
                      <div className="meta">
                        {output?.name || 'Output not set'}
                        {activity.planned_quarter && activity.planned_year && (
                          <> &middot; Q{activity.planned_quarter} {activity.planned_year}</>
                        )}
                      </div>
                      {relatedIndicators.length > 0 && (
                        <div className="related">
                          Feeds:{' '}
                          {relatedIndicators.map((ind) => (
                            <Link key={ind.id} to={`/indicators/${ind.id}`}>{ind.name}</Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {canEditStatus ? (
                      <select
                        className="select-input"
                        value={activity.status}
                        disabled={savingId === activity.id}
                        onChange={(e) => handleStatusChange(activity.id, e.target.value)}
                      >
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    ) : (
                      <span className={`status-pill ${statusLevel(activity.status)}`}>{activity.status}</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      ))}

      {resultAreas.every((ra) => ra.activities.length === 0) && (
        <div className="card empty-state">No activities logged yet.</div>
      )}
    </div>
  )
}

function statusLevel(status) {
  if (status === 'Completed') return 'good'
  if (status === 'In Progress') return 'warn'
  return 'none'
}

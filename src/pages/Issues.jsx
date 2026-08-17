import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Issues() {
  const { role } = useAuth()
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [description, setDescription] = useState('')
  const [owner, setOwner] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const canManage = role === 'project_staff'

  async function load() {
    setLoading(true)
    const { data, error } = await supabase.from('issues').select('*').order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setIssues(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleAdd(e) {
    e.preventDefault()
    if (!description.trim()) return
    setSubmitting(true)
    const { error } = await supabase.from('issues').insert({
      description: description.trim(),
      owner: owner.trim() || null,
      status: 'Open',
    })
    setSubmitting(false)
    if (!error) {
      setDescription('')
      setOwner('')
      load()
    } else {
      setError(error.message)
    }
  }

  async function toggleStatus(issue) {
    const newStatus = issue.status === 'Open' ? 'Resolved' : 'Open'
    await supabase.from('issues').update({ status: newStatus }).eq('id', issue.id)
    load()
  }

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Issues &amp; Risks</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        Short flags for anything that needs attention — one line each.
      </p>

      {canManage && (
        <form onSubmit={handleAdd} className="card" style={{ marginBottom: 20 }}>
          <label className="field-label" htmlFor="issue-desc">What's the issue?</label>
          <input
            id="issue-desc"
            className="text-input"
            placeholder="e.g. Rains delayed tree planting in Ganze"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ marginBottom: 14 }}
          />
          <label className="field-label" htmlFor="issue-owner">Who owns it?</label>
          <input
            id="issue-owner"
            className="text-input"
            placeholder="e.g. MEAL Officer"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            style={{ marginBottom: 14 }}
          />
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add issue'}
          </button>
        </form>
      )}

      {error && <p className="error-text">{error}</p>}
      {loading && <p>Loading…</p>}

      <div className="card">
        {!loading && issues.length === 0 && (
          <p className="placeholder-note" style={{ margin: 0 }}>No issues logged.</p>
        )}
        {issues.map((issue) => (
          <div key={issue.id} className="issue-row">
            <div className="top-line">
              <span>{issue.description}</span>
              {canManage ? (
                <button
                  className={`status-pill ${issue.status === 'Open' ? 'warn' : 'good'}`}
                  style={{ border: 'none', cursor: 'pointer' }}
                  onClick={() => toggleStatus(issue)}
                >
                  {issue.status}
                </button>
              ) : (
                <span className={`status-pill ${issue.status === 'Open' ? 'warn' : 'good'}`}>{issue.status}</span>
              )}
            </div>
            {issue.owner && <div className="owner">Owner: {issue.owner}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useLogframe } from '../hooks/useLogframe'
import { useAuth } from '../context/AuthContext'
import { StatusBadge, ProgressBar } from '../components/StatusBits'
import { simplePctOfTarget } from '../lib/status'

const EDITABLE_FIELDS = ['entry_date', 'location', 'farmer_group', 'adult_female', 'adult_male', 'youth_female', 'youth_male']

export default function IndicatorDetail() {
  const { id } = useParams()
  const { loading: logframeLoading, indicators } = useLogframe()
  const { role, user } = useAuth()

  const [entries, setEntries] = useState([])
  const [historyByEntry, setHistoryByEntry] = useState({})
  const [entriesLoading, setEntriesLoading] = useState(true)
  const [entriesError, setEntriesError] = useState(null)
  const [busyEntryId, setBusyEntryId] = useState(null)
  const [editingEntryId, setEditingEntryId] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [expandedHistoryId, setExpandedHistoryId] = useState(null)

  const indicator = indicators.find((i) => i.id === id)
  const canVerify = role === 'project_staff'
  const canCorrect = role === 'project_staff'

  async function loadEntriesAndHistory() {
    setEntriesLoading(true)
    const { data: entryData, error: entryError } = await supabase
      .from('entries')
      .select('id, entry_date, location, farmer_group, adult_female, adult_male, youth_female, youth_male, total, verified, notes, submitted_by_profile:submitted_by(full_name, email)')
      .eq('indicator_id', id)
      .order('entry_date', { ascending: false })

    if (entryError) {
      setEntriesError(entryError.message)
      setEntriesLoading(false)
      return
    }
    setEntries(entryData || [])

    const entryIds = (entryData || []).map((e) => e.id)
    if (entryIds.length > 0) {
      const { data: historyData, error: historyError } = await supabase
        .from('entry_edit_history')
        .select('*, editor:edited_by(full_name, email)')
        .in('entry_id', entryIds)
        .order('edited_at', { ascending: true })

      if (!historyError) {
        const grouped = {}
        for (const h of historyData || []) {
          grouped[h.entry_id] = grouped[h.entry_id] || []
          grouped[h.entry_id].push(h)
        }
        setHistoryByEntry(grouped)
      }
    } else {
      setHistoryByEntry({})
    }

    setEntriesLoading(false)
  }

  useEffect(() => {
    loadEntriesAndHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function toggleVerified(entry) {
    setBusyEntryId(entry.id)
    await supabase.from('entries').update({ verified: !entry.verified }).eq('id', entry.id)
    setBusyEntryId(null)
    loadEntriesAndHistory()
  }

  function startEditing(entry) {
    setEditingEntryId(entry.id)
    setEditForm({
      entry_date: entry.entry_date,
      location: entry.location || '',
      farmer_group: entry.farmer_group || '',
      adult_female: entry.adult_female,
      adult_male: entry.adult_male,
      youth_female: entry.youth_female,
      youth_male: entry.youth_male,
    })
  }

  function cancelEditing() {
    setEditingEntryId(null)
    setEditForm(null)
  }

  async function saveCorrection(entry) {
    setBusyEntryId(entry.id)

    const previousValues = Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, entry[f]]))
    const newValues = {
      ...editForm,
      adult_female: parseInt(editForm.adult_female, 10) || 0,
      adult_male: parseInt(editForm.adult_male, 10) || 0,
      youth_female: parseInt(editForm.youth_female, 10) || 0,
      youth_male: parseInt(editForm.youth_male, 10) || 0,
    }

    const { error: updateError } = await supabase.from('entries').update(newValues).eq('id', entry.id)

    if (!updateError) {
      await supabase.from('entry_edit_history').insert({
        entry_id: entry.id,
        edited_by: user?.id,
        previous_values: previousValues,
        new_values: newValues,
      })
    }

    setBusyEntryId(null)
    setEditingEntryId(null)
    setEditForm(null)
    loadEntriesAndHistory()
  }

  if (logframeLoading) return <p>Loading…</p>
  if (!indicator) return <p className="error-text">Indicator not found.</p>

  const pct = simplePctOfTarget(indicator.achievedTotal, indicator.overall_target)

  return (
    <div>
      <Link to="/indicators" className="back-link">&larr; Back to Indicator Register</Link>

      {(indicator.outcome || indicator.output) && (
        <div style={{ fontSize: '0.78rem', color: 'var(--status-none)', marginBottom: 6 }}>
          {indicator.outcome?.name?.split(':')[0]}
          {indicator.output && !indicator.output.code?.endsWith('-OUTCOME') && ` › ${indicator.output.code}`}
        </div>
      )}

      <h1 style={{ marginBottom: 4 }}>{indicator.name}</h1>
      <div style={{ marginBottom: 10 }}>
        <StatusBadge status={indicator.status} />
      </div>

      {indicator.definition && (
        <p style={{ color: 'var(--canopy-900)' }}>{indicator.definition}</p>
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <ProgressBar pct={pct ?? 0} />
        <div className="detail-grid">
          <Stat label="Baseline" value={indicator.baseline_display || `${formatNumber(indicator.baseline)} ${indicator.unit}`} />
          <Stat label="Overall target" value={indicator.target_display || `${formatNumber(indicator.overall_target)} ${indicator.unit}`} />
          <Stat label="Achieved so far" value={`${formatNumber(indicator.achievedTotal)} ${indicator.unit}`} />
          <Stat label="% of target" value={pct === null ? '—' : `${pct}%`} />
        </div>
      </div>

      {indicator.tracks_disaggregation && (
        <>
          <h2 className="section-title">Disaggregation breakdown</h2>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="detail-grid">
              <Stat label="Adult Female" value={formatNumber(indicator.achievedAdultFemale)} />
              <Stat label="Adult Male" value={formatNumber(indicator.achievedAdultMale)} />
              <Stat label="Youth Female" value={formatNumber(indicator.achievedYouthFemale)} />
              <Stat label="Youth Male" value={formatNumber(indicator.achievedYouthMale)} />
            </div>
          </div>
        </>
      )}

      <h2 className="section-title">Details</h2>
      <div className="card" style={{ marginBottom: 20 }}>
        <DetailLine label="Means of verification" value={indicator.means_of_verification || 'Not specified yet'} />
        <DetailLine label="Responsible" value={indicator.responsible_role || 'Not specified yet'} />
        <DetailLine label="Unit" value={indicator.unit} last />
      </div>

      <h2 className="section-title">Entries ({entries.length})</h2>
      <div className="card">
        {entriesLoading && <p className="placeholder-note" style={{ margin: 0 }}>Loading entries…</p>}
        {entriesError && <p className="error-text">Could not load entries: {entriesError}</p>}
        {!entriesLoading && entries.length === 0 && (
          <p className="placeholder-note" style={{ margin: 0 }}>No entries logged yet for this indicator.</p>
        )}

        {entries.map((e) => {
          const isEditing = editingEntryId === e.id
          const history = historyByEntry[e.id] || []
          const isBusy = busyEntryId === e.id

          return (
            <div key={e.id} className="entry-list-item" style={{ display: 'block' }}>
              {!isEditing ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div>
                      {e.location || e.farmer_group || 'No location noted'}
                      <VerifiedPill verified={e.verified} />
                    </div>
                    <div className="who">
                      Logged by {e.submitted_by_profile?.full_name || e.submitted_by_profile?.email || 'Unknown'} on {formatDate(e.entry_date)}
                    </div>
                    {history.length > 0 && (
                      <button
                        type="button"
                        className="signout"
                        style={{ fontSize: '0.75rem', marginTop: 4, color: 'var(--lagoon-600)' }}
                        onClick={() => setExpandedHistoryId(expandedHistoryId === e.id ? null : e.id)}
                      >
                        {expandedHistoryId === e.id ? 'Hide edit history' : `Edit history (${history.length})`}
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{e.total} total</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {canVerify && (
                        <button
                          type="button"
                          className="signout"
                          style={{ fontSize: '0.75rem' }}
                          disabled={isBusy}
                          onClick={() => toggleVerified(e)}
                        >
                          {e.verified ? 'Unverify' : 'Mark verified'}
                        </button>
                      )}
                      {canCorrect && (
                        <button
                          type="button"
                          className="signout"
                          style={{ fontSize: '0.75rem' }}
                          disabled={isBusy}
                          onClick={() => startEditing(e)}
                        >
                          Correct
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <EntryEditForm
                  form={editForm}
                  setForm={setEditForm}
                  onCancel={cancelEditing}
                  onSave={() => saveCorrection(e)}
                  saving={isBusy}
                />
              )}

              {expandedHistoryId === e.id && history.length > 0 && (
                <EntryHistory history={history} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function VerifiedPill({ verified }) {
  return verified
    ? <span className="status-pill good" style={{ marginLeft: 8 }}>✓ Verified</span>
    : <span className="status-pill none" style={{ marginLeft: 8 }}>Unverified</span>
}

function EntryEditForm({ form, setForm, onCancel, onSave, saving }) {
  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  return (
    <div style={{ background: 'var(--soil-100)', borderRadius: 'var(--radius)', padding: 14, marginTop: 6 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 130 }}>
          <label className="field-label">Date</label>
          <input type="date" className="text-input" value={form.entry_date} onChange={(e) => set('entry_date', e.target.value)} />
        </div>
        <div style={{ flex: 1, minWidth: 130 }}>
          <label className="field-label">Farmer group</label>
          <input className="text-input" value={form.farmer_group} onChange={(e) => set('farmer_group', e.target.value)} />
        </div>
        <div style={{ flex: 1, minWidth: 130 }}>
          <label className="field-label">Location</label>
          <input className="text-input" value={form.location} onChange={(e) => set('location', e.target.value)} />
        </div>
      </div>

      <div className="number-grid" style={{ marginTop: 0 }}>
        <NumberField label="Adult Female" value={form.adult_female} onChange={(v) => set('adult_female', v)} />
        <NumberField label="Adult Male" value={form.adult_male} onChange={(v) => set('adult_male', v)} />
        <NumberField label="Youth Female" value={form.youth_female} onChange={(v) => set('youth_female', v)} />
        <NumberField label="Youth Male" value={form.youth_male} onChange={(v) => set('youth_male', v)} />
      </div>

      <p className="placeholder-note" style={{ marginTop: 0 }}>
        Saving keeps the original values in this entry's edit history — nothing is silently overwritten.
      </p>

      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="btn-primary" disabled={saving} onClick={onSave}>
          {saving ? 'Saving…' : 'Save correction'}
        </button>
        <button type="button" className="signout" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </div>
  )
}

function NumberField({ label, value, onChange }) {
  return (
    <div className="number-field">
      <label>{label}</label>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(e) => {
          const v = e.target.value
          if (v === '' || /^\d*$/.test(v)) onChange(v)
        }}
      />
    </div>
  )
}

function EntryHistory({ history }) {
  return (
    <div style={{ marginTop: 8, borderLeft: '2px solid var(--soil-200)', paddingLeft: 12 }}>
      {history.map((h) => (
        <div key={h.id} style={{ fontSize: '0.78rem', marginBottom: 10 }}>
          <div style={{ color: 'var(--status-none)' }}>
            Corrected by {h.editor?.full_name || h.editor?.email || 'Unknown'} on {formatDate(h.edited_at)}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 4, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 600 }}>Original</div>
              <ValueSummary values={h.previous_values} />
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Corrected to</div>
              <ValueSummary values={h.new_values} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function ValueSummary({ values }) {
  return (
    <div>
      {values.entry_date} &middot; {values.farmer_group || values.location || '—'}<br />
      AF {values.adult_female} / AM {values.adult_male} / YF {values.youth_female} / YM {values.youth_male}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="detail-stat">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  )
}

function DetailLine({ label, value, last }) {
  return (
    <div style={{ padding: '8px 0', borderBottom: last ? 'none' : '1px solid var(--soil-200)' }}>
      <div style={{ fontSize: '0.78rem', color: 'var(--status-none)' }}>{label}</div>
      <div>{value}</div>
    </div>
  )
}

function formatNumber(n) {
  if (n === null || n === undefined) return '—'
  return Number(n).toLocaleString()
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

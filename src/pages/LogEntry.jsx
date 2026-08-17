import { useEffect, useMemo, useState } from 'react'
import { useLogframe } from '../hooks/useLogframe'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import { checkAnomalousTotal } from '../lib/dataQuality'

const today = () => new Date().toISOString().slice(0, 10)

const BLANK_COUNTS = { adult_female: '', adult_male: '', youth_female: '', youth_male: '' }

export default function LogEntry() {
  const { loading, resultAreas } = useLogframe()
  const { user } = useAuth()

  const [indicatorId, setIndicatorId] = useState('')
  const [entryDate, setEntryDate] = useState(today())
  const [location, setLocation] = useState('')
  const [farmerGroup, setFarmerGroup] = useState('')
  const [counts, setCounts] = useState(BLANK_COUNTS)
  const [crossCheckTotal, setCrossCheckTotal] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const [historicalTotals, setHistoricalTotals] = useState([])
  const [anomalyWarning, setAnomalyWarning] = useState(null)
  const [anomalyAcknowledged, setAnomalyAcknowledged] = useState(false)

  const flatIndicators = useMemo(() => {
    const list = []
    for (const ra of resultAreas) {
      for (const ind of ra.indicators) {
        list.push({ ...ind, raName: ra.name })
      }
    }
    return list
  }, [resultAreas])

  const selectedIndicator = flatIndicators.find((i) => i.id === indicatorId)

  const total = ['adult_female', 'adult_male', 'youth_female', 'youth_male']
    .reduce((sum, key) => sum + (parseInt(counts[key], 10) || 0), 0)

  // Guardrail 1: date, indicator, and at least one disaggregated number
  // are required before Submit is enabled.
  const isValid = Boolean(indicatorId) && Boolean(entryDate) && total > 0

  // Guardrail 2: optional cross-check total, gentle inline warning only —
  // never blocks submission.
  const crossCheckMismatch = useMemo(() => {
    if (crossCheckTotal === '') return null
    const expected = parseInt(crossCheckTotal, 10)
    if (Number.isNaN(expected)) return null
    if (expected !== total) {
      return `The four numbers add up to ${total}, but you entered ${expected} as the expected total — worth a quick check, but you can still submit.`
    }
    return null
  }, [crossCheckTotal, total])

  // Load recent history for the selected indicator, for guardrail 3.
  useEffect(() => {
    setAnomalyWarning(null)
    setAnomalyAcknowledged(false)
    if (!indicatorId) {
      setHistoricalTotals([])
      return
    }
    let cancelled = false
    supabase
      .from('entries')
      .select('total')
      .eq('indicator_id', indicatorId)
      .order('entry_date', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (!cancelled) setHistoricalTotals((data || []).map((r) => r.total))
      })
    return () => { cancelled = true }
  }, [indicatorId])

  function updateCount(key, value) {
    if (value !== '' && !/^\d*$/.test(value)) return
    setCounts((c) => ({ ...c, [key]: value }))
    setAnomalyAcknowledged(false)
    setAnomalyWarning(null)
  }

  function resetForKeepLogging() {
    setCounts(BLANK_COUNTS)
    setCrossCheckTotal('')
    setAnomalyWarning(null)
    setAnomalyAcknowledged(false)
    setSuccess(false)
  }

  function resetFully() {
    setIndicatorId('')
    setEntryDate(today())
    setLocation('')
    setFarmerGroup('')
    setCounts(BLANK_COUNTS)
    setCrossCheckTotal('')
    setAnomalyWarning(null)
    setAnomalyAcknowledged(false)
    setSuccess(false)
  }

  async function performInsert() {
    setSubmitting(true)
    const { error: insertError } = await supabase.from('entries').insert({
      indicator_id: indicatorId,
      entry_date: entryDate,
      location: location || null,
      farmer_group: farmerGroup || null,
      adult_female: parseInt(counts.adult_female, 10) || 0,
      adult_male: parseInt(counts.adult_male, 10) || 0,
      youth_female: parseInt(counts.youth_female, 10) || 0,
      youth_male: parseInt(counts.youth_male, 10) || 0,
      submitted_by: user?.id,
    })
    setSubmitting(false)

    if (insertError) {
      setError(insertError.message)
      return
    }
    setSuccess(true)
    setAnomalyWarning(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!isValid) {
      setError('Please choose an indicator, a date, and enter at least one count.')
      return
    }

    // Guardrail 3: soft warning, not a block — gate the actual submit
    // behind an explicit "submit anyway" once, per set of numbers.
    if (!anomalyAcknowledged) {
      const anomaly = checkAnomalousTotal(total, historicalTotals)
      if (anomaly) {
        setAnomalyWarning(anomaly)
        return
      }
    }

    await performInsert()
  }

  async function handleSubmitAnyway() {
    setAnomalyAcknowledged(true)
    setAnomalyWarning(null)
    await performInsert()
  }

  if (loading) return <p>Loading…</p>

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Log an Entry</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        Record numbers against an indicator from the field.
      </p>

      {success && (
        <div className="success-banner">
          Entry saved. Thank you! Log another one below.
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <label className="field-label" htmlFor="indicator">Indicator</label>
        <select
          id="indicator"
          className="select-input"
          style={{ width: '100%', marginBottom: 6 }}
          value={indicatorId}
          onChange={(e) => { setIndicatorId(e.target.value); setSuccess(false) }}
        >
          <option value="">Choose an indicator…</option>
          {resultAreas.map((ra) => (
            <optgroup key={ra.id} label={ra.name}>
              {ra.indicators.map((ind) => (
                <option key={ind.id} value={ind.id}>{ind.name}</option>
              ))}
            </optgroup>
          ))}
        </select>

        {selectedIndicator?.definition && (
          <div className="hint-box">{selectedIndicator.definition}</div>
        )}

        <label className="field-label" htmlFor="entry-date">Date</label>
        <input
          id="entry-date"
          type="date"
          className="text-input"
          value={entryDate}
          onChange={(e) => setEntryDate(e.target.value)}
          style={{ marginBottom: 14 }}
        />

        <label className="field-label" htmlFor="farmer-group">Farmer group</label>
        <input
          id="farmer-group"
          className="text-input"
          placeholder="e.g. Mnarani Farmers Group"
          value={farmerGroup}
          onChange={(e) => setFarmerGroup(e.target.value)}
          style={{ marginBottom: 14 }}
        />

        <label className="field-label" htmlFor="location">Location</label>
        <input
          id="location"
          className="text-input"
          placeholder="e.g. Kilifi North Ward"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          style={{ marginBottom: 6 }}
        />

        <div className="number-grid">
          <NumberField label="Adult Female" value={counts.adult_female} onChange={(v) => updateCount('adult_female', v)} />
          <NumberField label="Adult Male" value={counts.adult_male} onChange={(v) => updateCount('adult_male', v)} />
          <NumberField label="Youth Female" value={counts.youth_female} onChange={(v) => updateCount('youth_female', v)} />
          <NumberField label="Youth Male" value={counts.youth_male} onChange={(v) => updateCount('youth_male', v)} />
        </div>

        <div className="running-total">
          <div className="value">{total}</div>
          <div className="label">Running total</div>
        </div>

        {/* Optional — only worth showing once someone has actually started
            entering numbers, so it stays invisible until it's useful. */}
        {total > 0 && (
          <div style={{ marginBottom: 6 }}>
            <label className="field-label" htmlFor="cross-check-total">
              Know the total already? (optional check)
            </label>
            <input
              id="cross-check-total"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className="text-input"
              placeholder="e.g. total attendees from your register"
              value={crossCheckTotal}
              onChange={(e) => {
                const v = e.target.value
                if (v === '' || /^\d*$/.test(v)) setCrossCheckTotal(v)
              }}
            />
          </div>
        )}
        {crossCheckMismatch && (
          <div className="inline-warning">{crossCheckMismatch}</div>
        )}

        {anomalyWarning && (
          <div className="anomaly-warning">
            <p>{anomalyWarning.message}</p>
            <div className="actions">
              <button type="button" className="btn-primary" onClick={handleSubmitAnyway} disabled={submitting}>
                {submitting ? 'Saving…' : 'Submit anyway'}
              </button>
              <button type="button" className="signout" onClick={() => setAnomalyWarning(null)}>
                Let me review the numbers
              </button>
            </div>
          </div>
        )}

        {error && <div className="error-text" style={{ marginBottom: 10 }}>{error}</div>}

        {!anomalyWarning && (
          <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={submitting || !isValid}>
            {submitting ? 'Saving…' : 'Submit entry'}
          </button>
        )}

        {success && (
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', marginTop: 10, background: 'var(--lagoon-600)' }}
            onClick={resetForKeepLogging}
          >
            Log another for this group
          </button>
        )}
        {success && (
          <button
            type="button"
            className="signout"
            style={{ display: 'block', margin: '12px auto 0', color: 'var(--canopy-700)' }}
            onClick={resetFully}
          >
            Start a completely new entry
          </button>
        )}
      </form>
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
        placeholder="0"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

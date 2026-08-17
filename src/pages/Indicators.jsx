import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLogframe } from '../hooks/useLogframe'
import { StatusBadge, ProgressBar } from '../components/StatusBits'
import { simplePctOfTarget } from '../lib/status'

export default function Indicators() {
  const { loading, error, indicators, outcomes, outputs } = useLogframe()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')

  const outcomeFilter = searchParams.get('outcome') || ''
  const outputFilter = searchParams.get('output') || ''

  // Outputs available in the Output dropdown narrow to the chosen Outcome,
  // so the two filters work together rather than fighting each other.
  const outputChoices = useMemo(
    () => outputs.filter((o) => !outcomeFilter || o.outcome_id === outcomeFilter),
    [outputs, outcomeFilter]
  )

  const groups = useMemo(
    () => buildGroups(indicators, outcomes, outputs, query, outcomeFilter, outputFilter),
    [indicators, outcomes, outputs, query, outcomeFilter, outputFilter]
  )

  if (loading) return <p>Loading indicators…</p>
  if (error) return <p className="error-text">Could not load indicators: {error}</p>

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    // Changing the outcome clears any output choice that no longer belongs to it.
    if (key === 'outcome') next.delete('output')
    setSearchParams(next)
  }

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Indicator Register</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        Every indicator's target and achieved-so-far total, calculated live from entries.
      </p>

      <div className="search-row">
        <input
          className="text-input"
          placeholder="Search indicators…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="select-input"
          value={outcomeFilter}
          onChange={(e) => updateFilter('outcome', e.target.value)}
        >
          <option value="">All outcomes</option>
          {outcomes.map((oc) => (
            <option key={oc.id} value={oc.id}>{shortLabel(oc.name)}</option>
          ))}
        </select>
        <select
          className="select-input"
          value={outputFilter}
          onChange={(e) => updateFilter('output', e.target.value)}
        >
          <option value="">All outputs</option>
          {outputChoices.map((op) => (
            <option key={op.id} value={op.id}>{op.code}</option>
          ))}
        </select>
      </div>

      {groups.length === 0 && (
        <div className="card empty-state">No indicators match your search.</div>
      )}

      {groups.map((outcomeGroup) => (
        <div key={outcomeGroup.id}>
          <div className="ra-group-header" style={{ fontSize: '0.85rem' }}>{outcomeGroup.name}</div>

          {outcomeGroup.outputGroups.map((outputGroup) => (
            <div key={outputGroup.id} style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--canopy-700)', margin: '6px 0' }}>
                {outputGroup.isOutcomeLevel ? 'Outcome-level indicators' : outputGroup.name}
              </div>
              <div className="card">
                {outputGroup.indicators.map((ind) => {
                  const pct = simplePctOfTarget(ind.achievedTotal, ind.overall_target)
                  return (
                    <Link key={ind.id} to={`/indicators/${ind.id}`} className="indicator-row">
                      <div className="top-line">
                        <span className="name">{ind.name}</span>
                        <span className="figures">
                          {formatNumber(ind.achievedTotal)} / {ind.target_display || formatNumber(ind.overall_target)}
                        </span>
                      </div>
                      <ProgressBar pct={pct ?? 0} />
                      <div className="meta" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                        <span>Baseline: {ind.baseline_display || formatNumber(ind.baseline)}</span>
                        <StatusBadge status={ind.status} />
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function buildGroups(indicators, outcomes, outputs, query, outcomeFilter, outputFilter) {
  const q = query.trim().toLowerCase()

  return outcomes
    .filter((oc) => !outcomeFilter || oc.id === outcomeFilter)
    .map((oc) => {
      const ocOutputs = outputs.filter((op) => op.outcome_id === oc.id)
      const outputGroups = ocOutputs
        .filter((op) => !outputFilter || op.id === outputFilter)
        .map((op) => ({
          id: op.id,
          name: op.name,
          isOutcomeLevel: op.code.endsWith('-OUTCOME'),
          sortOrder: op.sort_order,
          indicators: indicators.filter(
            (ind) => ind.output_id === op.id && (!q || ind.name.toLowerCase().includes(q))
          ),
        }))
        .filter((g) => g.indicators.length > 0)
        .sort((a, b) => a.sortOrder - b.sortOrder)

      return { id: oc.id, name: oc.name, outputGroups }
    })
    .filter((g) => g.outputGroups.length > 0)
}

function shortLabel(fullName) {
  // Outcome names are long ("SO1: Strengthened member based FOs to
  // deliver..."). The dropdown just needs the "SO1: <short bit>" lead-in.
  const colonIndex = fullName.indexOf(':')
  if (colonIndex === -1) return fullName
  const prefix = fullName.slice(0, colonIndex + 1)
  const rest = fullName.slice(colonIndex + 1).trim()
  const shortRest = rest.length > 46 ? rest.slice(0, 46) + '…' : rest
  return `${prefix} ${shortRest}`
}

function formatNumber(n) {
  if (n === null || n === undefined) return '—'
  return Number(n).toLocaleString()
}

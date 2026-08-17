import { useState } from 'react'
import { useLogframe } from '../hooks/useLogframe'
import { supabase } from '../lib/supabaseClient'
import { PERIOD_TYPES, getPeriodRange } from '../lib/reportPeriods'
import { simplePctOfTarget } from '../lib/status'
import { exportReportPdf } from '../lib/pdfReport'

export default function Reports() {
  const { loading, error, resultAreas, indicators } = useLogframe()

  const [periodType, setPeriodType] = useState('quarter')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  const [report, setReport] = useState(null) // { periodLabel, rows }
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState('')

  async function handleGenerate() {
    setGenError('')
    const range = getPeriodRange(periodType, customStart, customEnd)
    if (!range) {
      setGenError('Please choose a start and end date.')
      return
    }

    setGenerating(true)

    // Pull raw entries for the period directly — the period-achieved
    // figure is summed here, never typed in.
    const { data: periodEntries, error: fetchError } = await supabase
      .from('entries')
      .select('indicator_id, total')
      .gte('entry_date', range.start)
      .lte('entry_date', range.end)

    setGenerating(false)

    if (fetchError) {
      setGenError(fetchError.message)
      return
    }

    const periodTotals = {}
    for (const e of periodEntries || []) {
      periodTotals[e.indicator_id] = (periodTotals[e.indicator_id] || 0) + (e.total || 0)
    }

    const rows = indicators
      .map((ind) => {
        const ra = resultAreas.find((r) => r.id === ind.resultAreaId)
        return {
          resultArea: ra?.name || '—',
          outcome: ind.outcome?.name || '—',
          indicatorName: ind.name,
          baseline: ind.baseline,
          target: ind.overall_target,
          unit: ind.unit,
          achievedPeriod: periodTotals[ind.id] || 0,
          achievedCumulative: ind.achievedTotal,
          pctAchievement: simplePctOfTarget(ind.achievedTotal, ind.overall_target),
          resultAreaSort: ra?.sort_order ?? 0,
        }
      })
      .sort((a, b) => a.resultAreaSort - b.resultAreaSort || a.indicatorName.localeCompare(b.indicatorName))

    setReport({ periodLabel: range.label, rows })
  }

  function handleExport() {
    if (!report) return
    exportReportPdf({
      periodLabel: report.periodLabel,
      generatedAt: new Date().toLocaleString(),
      rows: report.rows,
    })
  }

  if (loading) return <p>Loading…</p>
  if (error) return <p className="error-text">Could not load report data: {error}</p>

  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Reports</h1>
      <p style={{ color: 'var(--status-none)', marginTop: 0 }}>
        Pick a period, click Generate, then Export — every figure comes straight from logged entries.
      </p>

      <div className="card" style={{ marginBottom: 20 }}>
        <label className="field-label" htmlFor="period-type">Period</label>
        <select
          id="period-type"
          className="select-input"
          style={{ width: '100%', marginBottom: 14 }}
          value={periodType}
          onChange={(e) => { setPeriodType(e.target.value); setReport(null) }}
        >
          {PERIOD_TYPES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>

        {periodType === 'custom' && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label className="field-label" htmlFor="start-date">Start date</label>
              <input id="start-date" type="date" className="text-input" value={customStart}
                     onChange={(e) => { setCustomStart(e.target.value); setReport(null) }} />
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label className="field-label" htmlFor="end-date">End date</label>
              <input id="end-date" type="date" className="text-input" value={customEnd}
                     onChange={(e) => { setCustomEnd(e.target.value); setReport(null) }} />
            </div>
          </div>
        )}

        {genError && <div className="error-text" style={{ marginBottom: 10 }}>{genError}</div>}

        <button className="btn-primary" onClick={handleGenerate} disabled={generating}>
          {generating ? 'Generating…' : 'Generate report'}
        </button>
      </div>

      {report && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 10 }}>
            <h2 className="section-title" style={{ margin: 0 }}>
              {report.periodLabel} &middot; {report.rows.length} indicators
            </h2>
            <button className="btn-primary" style={{ background: 'var(--lagoon-600)' }} onClick={handleExport}>
              Export as PDF
            </button>
          </div>

          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--soil-200)' }}>
                  <Th>Result Area</Th>
                  <Th>Outcome</Th>
                  <Th>Indicator</Th>
                  <Th align="right">Baseline</Th>
                  <Th align="right">Target</Th>
                  <Th align="right">Achieved (period)</Th>
                  <Th align="right">Cumulative</Th>
                  <Th align="right">% achieved</Th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--soil-200)' }}>
                    <Td>{r.resultArea}</Td>
                    <Td>{r.outcome}</Td>
                    <Td>{r.indicatorName}</Td>
                    <Td align="right">{fmt(r.baseline)}</Td>
                    <Td align="right">{fmt(r.target)} {r.unit}</Td>
                    <Td align="right">{fmt(r.achievedPeriod)} {r.unit}</Td>
                    <Td align="right">{fmt(r.achievedCumulative)} {r.unit}</Td>
                    <Td align="right">{r.pctAchievement === null ? '—' : `${r.pctAchievement}%`}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function Th({ children, align }) {
  return <th style={{ padding: '8px 10px', textAlign: align || 'left', whiteSpace: 'nowrap' }}>{children}</th>
}
function Td({ children, align }) {
  return <td style={{ padding: '8px 10px', textAlign: align || 'left', whiteSpace: 'nowrap' }}>{children}</td>
}

function fmt(n) {
  if (n === null || n === undefined) return '—'
  return Number(n).toLocaleString()
}

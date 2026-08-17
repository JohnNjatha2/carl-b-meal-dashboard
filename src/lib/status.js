import { projectPaceFraction } from './projectDates'

// Status thresholds, applied consistently everywhere:
//   >= 90% of pace-adjusted target -> green  "On track"
//   >= 60% of pace-adjusted target -> amber  "Behind, recoverable"
//   <  60% of pace-adjusted target -> red    "Significantly behind"
//   no entries logged at all       -> grey   "No data yet"
const GREEN_THRESHOLD = 90
const AMBER_THRESHOLD = 60

export function computeIndicatorStatus(indicator, achievedTotal, entryCount) {
  if (!entryCount || entryCount === 0) {
    return { level: 'none', label: 'No data yet' }
  }

  const pace = projectPaceFraction()
  const paceTarget = (indicator.overall_target || 0) * pace

  if (paceTarget <= 0) {
    // No target set, or project hasn't started yet — can't judge pace.
    return { level: 'none', label: 'No target set' }
  }

  const pct = (achievedTotal / paceTarget) * 100

  if (pct >= GREEN_THRESHOLD) return { level: 'good', label: 'On track', pct }
  if (pct >= AMBER_THRESHOLD) return { level: 'warn', label: 'Behind, recoverable', pct }
  return { level: 'bad', label: 'Significantly behind', pct }
}

// Roll many indicator statuses up into one Result Area status.
// Indicators with no data are excluded from the average (they show up
// separately in the needs-attention list instead) unless NONE of the
// area's indicators have any data yet, in which case the whole area is grey.
export function computeResultAreaStatus(indicatorStatuses) {
  const withData = indicatorStatuses.filter((s) => typeof s.pct === 'number')

  if (withData.length === 0) {
    return { level: 'none', label: 'No data yet' }
  }

  const avgPct = withData.reduce((sum, s) => sum + s.pct, 0) / withData.length

  if (avgPct >= GREEN_THRESHOLD) return { level: 'good', label: 'On track', pct: avgPct }
  if (avgPct >= AMBER_THRESHOLD) return { level: 'warn', label: 'Behind, recoverable', pct: avgPct }
  return { level: 'bad', label: 'Significantly behind', pct: avgPct }
}

export function simplePctOfTarget(achievedTotal, overallTarget) {
  if (!overallTarget || overallTarget <= 0) return null
  return Math.min(100, Math.round((achievedTotal / overallTarget) * 1000) / 10)
}

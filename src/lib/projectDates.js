// CARL-B project runs January 2026 to December 2028.
export const PROJECT_START = new Date('2026-01-01T00:00:00Z')
export const PROJECT_END = new Date('2028-12-31T23:59:59Z')

// How "on track" is judged everywhere in the app:
// pace = how much of the project's total time has elapsed.
// A target is "on pace" if achieved-so-far >= pace x overall_target.
// This is a simple straight-line assumption (targets are treated as
// building up evenly over the 3 years), not a substitute for real
// year-by-year targets once those are set per indicator.
export function projectPaceFraction(today = new Date()) {
  const total = PROJECT_END.getTime() - PROJECT_START.getTime()
  const elapsed = today.getTime() - PROJECT_START.getTime()
  return Math.min(1, Math.max(0, elapsed / total))
}

// A "reporting period" for the needs-attention list on the Home Dashboard:
// an indicator with no entry logged in this many days is flagged as stale.
export const REPORTING_PERIOD_DAYS = 90

// Data Quality page: an unverified entry older than this many days is
// flagged for MEAL staff follow-up.
export const UNVERIFIED_ALERT_DAYS = 14

// A new entry is flagged as unusual if there's enough history to judge
// against (at least 3 past entries) and it's well outside the normal
// range for that indicator. Thresholds are deliberately generous —
// this is a gentle "please double-check", not a hard rule.
const MIN_HISTORY_FOR_CHECK = 3
const HIGH_MULTIPLIER = 2.5
const LOW_MULTIPLIER = 0.4

export function checkAnomalousTotal(newTotal, pastTotals) {
  if (!pastTotals || pastTotals.length < MIN_HISTORY_FOR_CHECK) return null

  const average = pastTotals.reduce((sum, t) => sum + t, 0) / pastTotals.length
  if (average <= 0) return null

  if (newTotal > average * HIGH_MULTIPLIER) {
    return {
      direction: 'high',
      message: `This is much higher than usual for this indicator — recent entries have averaged around ${Math.round(average)}. Please double-check before submitting.`,
    }
  }
  if (newTotal < average * LOW_MULTIPLIER) {
    return {
      direction: 'low',
      message: `This is much lower than usual for this indicator — recent entries have averaged around ${Math.round(average)}. Please double-check before submitting.`,
    }
  }
  return null
}

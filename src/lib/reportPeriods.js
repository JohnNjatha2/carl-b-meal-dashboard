function toDateStr(d) {
  return d.toISOString().slice(0, 10)
}

function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1) }
function endOfMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0) }

function startOfQuarter(d) {
  const q = Math.floor(d.getMonth() / 3)
  return new Date(d.getFullYear(), q * 3, 1)
}
function endOfQuarter(d) {
  const q = Math.floor(d.getMonth() / 3)
  return new Date(d.getFullYear(), q * 3 + 3, 0)
}

function startOfYear(d) { return new Date(d.getFullYear(), 0, 1) }
function endOfYear(d) { return new Date(d.getFullYear(), 11, 31) }

export const PERIOD_TYPES = [
  { value: 'month', label: 'This month' },
  { value: 'quarter', label: 'This quarter' },
  { value: 'year', label: 'This year' },
  { value: 'custom', label: 'Custom date range' },
]

export function getPeriodRange(type, customStart, customEnd, today = new Date()) {
  switch (type) {
    case 'month':
      return { start: toDateStr(startOfMonth(today)), end: toDateStr(endOfMonth(today)), label: monthLabel(today) }
    case 'quarter': {
      const s = startOfQuarter(today)
      const q = Math.floor(today.getMonth() / 3) + 1
      return { start: toDateStr(s), end: toDateStr(endOfQuarter(today)), label: `Q${q} ${today.getFullYear()}` }
    }
    case 'year':
      return { start: toDateStr(startOfYear(today)), end: toDateStr(endOfYear(today)), label: `${today.getFullYear()}` }
    case 'custom':
      if (!customStart || !customEnd) return null
      return { start: customStart, end: customEnd, label: `${customStart} to ${customEnd}` }
    default:
      return null
  }
}

function monthLabel(d) {
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

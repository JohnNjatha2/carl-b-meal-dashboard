import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

export function exportReportPdf({ periodLabel, generatedAt, rows }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt' })

  doc.setFontSize(16)
  doc.setTextColor(22, 50, 31) // canopy-900
  doc.text('CARL-B MEAL Report', 40, 42)

  doc.setFontSize(10)
  doc.setTextColor(90, 90, 90)
  doc.text('Kwetu Training Centre, Kilifi County — in partnership with Vi Agroforestry', 40, 58)
  doc.text(`Reporting period: ${periodLabel}`, 40, 74)
  doc.text(`Generated: ${generatedAt}`, 40, 88)

  autoTable(doc, {
    startY: 104,
    head: [[
      'Result Area', 'Outcome', 'Indicator', 'Baseline', 'Target',
      'Achieved (period)', 'Cumulative achieved', '% achievement',
    ]],
    body: rows.map((r) => [
      r.resultArea,
      r.outcome,
      r.indicatorName,
      formatNum(r.baseline),
      `${formatNum(r.target)} ${r.unit}`,
      `${formatNum(r.achievedPeriod)} ${r.unit}`,
      `${formatNum(r.achievedCumulative)} ${r.unit}`,
      r.pctAchievement === null ? '—' : `${r.pctAchievement}%`,
    ]),
    styles: { fontSize: 8, cellPadding: 5 },
    headStyles: { fillColor: [43, 91, 57], textColor: 255 }, // canopy-700
    alternateRowStyles: { fillColor: [246, 242, 234] }, // soil-100
    columnStyles: {
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
  })

  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(140, 140, 140)
    doc.text(
      'Every figure above is the direct sum of logged field entries.',
      40,
      doc.internal.pageSize.getHeight() - 20
    )
  }

  const filename = `CARL-B-MEAL-Report-${periodLabel.replace(/\s+/g, '-')}.pdf`
  doc.save(filename)
}

function formatNum(n) {
  if (n === null || n === undefined) return '—'
  return Number(n).toLocaleString()
}

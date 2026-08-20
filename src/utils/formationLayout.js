export const FORMATIONS = ['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '3-4-3', '5-3-2', '4-5-1', '5-4-1']

function rowGroup(rowIndex, totalRows) {
  if (rowIndex === 0) return 'Defender'
  if (rowIndex === totalRows - 1) return 'Forward'
  return 'Midfielder'
}

/**
 * Parses a formation string ("4-3-3") into an ordered list of pitch slots,
 * from goalkeeper through to the front row, with normalized 0-100 x/y
 * coordinates for a vertical pitch (y=0 attack end, y=100 own goal end).
 */
export function getSlotPositions(formation) {
  const rows = formation.split('-').map(Number)
  const slots = [{ slotId: 'GK', group: 'Goalkeeper', x: 50, y: 90, rowIndex: -1 }]

  rows.forEach((count, rowIndex) => {
    const y = 78 - rowIndex * (60 / (rows.length - 1 || 1))
    const group = rowGroup(rowIndex, rows.length)
    for (let i = 0; i < count; i++) {
      const x = (100 / (count + 1)) * (i + 1)
      slots.push({ slotId: `${rowIndex}-${i}`, group, x, y, rowIndex })
    }
  })

  return slots
}

/**
 * Returns how many starters each position bucket needs for a formation,
 * e.g. "4-3-3" -> { Goalkeeper: 1, Defender: 4, Midfielder: 3, Forward: 3 }.
 */
export function getPositionCounts(formation) {
  const slots = getSlotPositions(formation)
  return slots.reduce((counts, slot) => {
    counts[slot.group] = (counts[slot.group] || 0) + 1
    return counts
  }, {})
}

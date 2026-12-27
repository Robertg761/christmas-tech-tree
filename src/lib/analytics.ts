export const ranges = { today: 'Today', '7d': '7 days', '30d': '30 days', all: 'All time' }
export type Range = keyof typeof ranges
export const timeZone = 'America/St_Johns'

export function isRange(value: string | null): value is Range {
  return value !== null && Object.hasOwn(ranges, value)
}

export type Counts = {
  visitors: number
  views: number
  contributors: number
  gifts: number
  // Only browsers with both a recorded view and a new gift within the period.
  converted: number
}

export type Report = {
  range: Range
  generatedAt: number
  firstView: string | null
  totals: Counts
  series: (Counts & { period: string })[]
}

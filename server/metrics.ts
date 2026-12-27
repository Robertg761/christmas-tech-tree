import { createHmac } from 'node:crypto'
import { timeZone, type Counts, type Range, type Report } from '../src/lib/analytics.js'
import { modify, type Store, type Tree } from './store.js'

export type Metrics = {
  recordView(owner: string, page: string, now: number): Promise<void>
  report(range: Range, now: number): Promise<Report>
}

// Calendar hours in the tree owner's time zone. Keep the SQL backfill in sync.
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})
export const hourOf = (ms: number) => clock.format(ms).replace(' ', 'T')
const dayMs = 86_400_000
const dateKey = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const zero = { visitors: 0, views: 0, contributors: 0, gifts: 0, converted: 0 }

export function interval(range: Range, now: number) {
  const hour = hourOf(now)
  const today = hour.slice(0, 10)
  const daysBack = range === '30d' ? 29 : range === '7d' ? 6 : 0
  const start = range === 'all' ? '' : dateKey(Date.parse(today) - daysBack * dayMs)
  return { start, hour, length: range === 'today' ? 13 : 10 }
}

// Missing buckets inside a measured period have zero activity. The dashboard
// treats visitor counts before firstView as unavailable, including in exports.
export function buildReport(
  range: Range,
  now: number,
  firstView: string | null,
  rows: (Counts & { period: string | null })[],
): Report {
  const { start, hour } = interval(range, now)
  const periods = new Map<string, Counts>()
  let totals = zero
  for (const { period, ...counts } of rows) {
    if (period === null) totals = counts
    else periods.set(period, counts)
  }
  const series: Report['series'] = []
  const add = (period: string) => series.push({ period, ...(periods.get(period) ?? zero) })
  if (range === 'today') {
    for (let i = 0; i <= Number(hour.slice(-2)); i++) add(start + 'T' + String(i).padStart(2, '0'))
  } else {
    const today = hour.slice(0, 10)
    const from = start || [...periods.keys()].sort()[0] || today
    for (let d = Date.parse(from); d <= Date.parse(today); d += dayMs) add(dateKey(d))
  }
  return { range, generatedAt: now, firstView, totals, series }
}

type Activity = { views: number; gifts: number; lastPage?: string }
export type History = Record<string, Record<string, Activity>>

function activity(history: History, salt: string, owner: string, now: number) {
  const visitor = createHmac('sha256', salt)
    .update('metrics/' + owner)
    .digest('hex')
  const bucket = (history[hourOf(now)] ??= {})
  return (bucket[visitor] ??= { views: 0, gifts: 0 })
}

// Old local/preview snapshots have no activity history. Seed it before the
// first change, so an edit or removal cannot move or erase an existing add.
export function historyFor(tree: Tree) {
  if (!tree.metrics) {
    tree.metrics = {}
    for (const gift of tree.devices) {
      if (!gift.example) activity(tree.metrics, tree.salt, gift.owner, gift.createdAt).gifts++
    }
  }
  return tree.metrics
}

export function recordGift(tree: Tree, owner: string, now: number) {
  activity(historyFor(tree), tree.salt, owner, now).gifts++
}

export const viewLimit = 120

export function snapshotMetrics(store: Store): Metrics {
  return {
    async recordView(owner, page, now) {
      await modify(store, (tree) => {
        const row = activity(historyFor(tree), tree.salt, owner, now)
        if (row.lastPage === page || row.views >= viewLimit) return
        row.views++
        row.lastPage = page
      })
    },
    async report(range, now) {
      const { tree } = await store.read()
      const { start, hour, length } = interval(range, now)
      const groups = new Map<string | null, Map<string, Activity>>()
      let firstView: string | null = null
      for (const [key, visitors] of Object.entries(historyFor(tree))) {
        if (key > hour) continue
        for (const [visitor, counts] of Object.entries(visitors)) {
          if (counts.views && (!firstView || key < firstView)) firstView = key
          if (key < start) continue
          for (const period of [key.slice(0, length), null]) {
            let people = groups.get(period)
            if (!people) groups.set(period, (people = new Map()))
            const row = people.get(visitor) ?? { views: 0, gifts: 0 }
            row.views += counts.views
            row.gifts += counts.gifts
            people.set(visitor, row)
          }
        }
      }
      const rows = Array.from(groups, ([period, people]) => {
        const totals = { period, ...zero }
        for (const { views, gifts } of people.values()) {
          totals.views += views
          totals.gifts += gifts
          if (views) totals.visitors++
          if (gifts) totals.contributors++
          if (views && gifts) totals.converted++
        }
        return totals
      })
      return buildReport(range, now, firstView, rows)
    },
  }
}

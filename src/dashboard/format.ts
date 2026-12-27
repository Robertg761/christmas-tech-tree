import { timeZone, type Counts, type Report } from '../lib/analytics'

export const number = new Intl.NumberFormat('en-CA').format
export const percent = new Intl.NumberFormat('en-CA', { style: 'percent', maximumFractionDigits: 1 }).format
export const time = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format

const shortDay = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
const fullDay = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' })
const hour = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric' })

// Period keys already express local time. Format them without applying a
// second offset if the owner opens the dashboard in another time zone.
export function day(key: string, short = false) {
  return (short ? shortDay : fullDay).format(Date.parse(key.slice(0, 10)))
}
export function label(key: string, short = false) {
  if (key.length === 10) return day(key, short)
  return hour.format(Date.parse(key + ':00:00Z'))
}
export function dates(report: Report) {
  const from = report.series[0].period.slice(0, 10)
  const to = report.series.at(-1)!.period.slice(0, 10)
  if (from === to) return day(to)
  return day(from, from.slice(0, 4) === to.slice(0, 4)) + ' – ' + day(to)
}

export function measured(report: Report, period: string) {
  return !!report.firstView && period >= report.firstView.slice(0, period.length)
}

export function csv(report: Report) {
  function row(label: string, { visitors, views, contributors, gifts, converted }: Counts, known: boolean) {
    return [
      label,
      known ? visitors : '',
      known ? views : '',
      contributors,
      gifts,
      known ? converted : '',
      visitors ? percent(converted / visitors) : '',
    ].join(',')
  }
  return (
    [
      'Period (' +
        timeZone +
        '),Unique visitors,Page views,Contributors,Gifts added,Visitors who contributed,Participation',
      ...report.series.map((item) =>
        row(
          item.period.replace('T', ' ') + (item.period.includes('T') ? ':00' : ''),
          item,
          measured(report, item.period),
        ),
      ),
      row('Whole period', report.totals, !!report.firstView),
    ].join('\r\n') + '\r\n'
  )
}

export function download(report: Report) {
  const url = URL.createObjectURL(new Blob([csv(report)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.download = 'unboxed-' + report.range + '-' + report.series.at(-1)!.period.slice(0, 10) + '.csv'
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

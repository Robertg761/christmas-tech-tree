import { useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Info } from 'lucide-react'
import type { Report } from '../lib/analytics'
import { day, label, measured, number, percent } from './format'

const people = ['visitors', 'contributors'] as const
const events = ['views', 'gifts'] as const
const names = {
  visitors: 'Unique visitors',
  views: 'Page views',
  contributors: 'Contributors',
  gifts: 'Gifts added',
}

function ticks(peak: number) {
  const rough = Math.max(peak / 4, 1)
  const unit = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].find((n) => n * unit >= rough)! * unit
  return Array.from({ length: Math.max(2, Math.ceil(peak / step)) + 1 }, (_, i) => i * step)
}

export function Activity({ report }: { report: Report }) {
  const [showPeople, setShowPeople] = useState(true)
  const [active, setActive] = useState<number | null>(null)
  const [audience, posts] = showPeople ? people : events
  const { series, firstView } = report
  const scale = ticks(series.reduce((max, row) => Math.max(max, row[audience], row[posts]), 0))
  const top = scale.at(-1)!
  const last = series.length - 1
  const selected = active === null ? last : Math.min(active, last)
  const row = series[selected]
  const position = (i: number) => ((i + 0.5) * 100) / series.length + '%'
  const value = measured(report, row.period) ? number(row[audience]) : '—'
  function inspect(event: PointerEvent<HTMLElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    setActive(
      Math.min(last, Math.max(0, Math.floor(((event.clientX - bounds.left) / bounds.width) * series.length))),
    )
  }
  const labels = Math.min(series.length, 5)
  const hourly = report.range === 'today'
  return (
    <section className="panel activity" aria-labelledby="activity-title">
      <div className="section-head">
        <h2 id="activity-title">{hourly ? 'Hourly' : 'Daily'} activity</h2>
        <div className="switch" role="group" aria-label="Chart metrics">
          <button aria-pressed={showPeople} onClick={() => setShowPeople(true)}>
            People
          </button>
          <button aria-pressed={!showPeople} onClick={() => setShowPeople(false)}>
            Views &amp; gifts
          </button>
        </div>
      </div>
      <div className="legend">
        {[audience, posts].map((key) => (
          <span key={key}>
            <i className={key} />
            {names[key]}
          </span>
        ))}
      </div>
      <div className="graph">
        {scale.map((tick) => (
          <div key={tick} className="gridline" style={{ bottom: (tick / top) * 100 + '%' }}>
            <span>{number(tick)}</span>
          </div>
        ))}
        <div
          className="plot"
          role="slider"
          tabIndex={0}
          aria-label={hourly ? 'Activity by hour' : 'Activity by date'}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={selected}
          aria-valuetext={
            label(row.period) +
            ', ' +
            names[audience] +
            ' ' +
            value +
            ', ' +
            names[posts] +
            ' ' +
            number(row[posts])
          }
          onPointerMove={inspect}
          onPointerDown={inspect}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'touch') setActive(null)
          }}
          onFocus={() => setActive((current) => current ?? last)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            switch (e.key) {
              case 'ArrowLeft':
              case 'ArrowDown':
                setActive(Math.max(0, selected - 1))
                break
              case 'ArrowRight':
              case 'ArrowUp':
                setActive(Math.min(last, selected + 1))
                break
              case 'Home':
                setActive(0)
                break
              case 'End':
                setActive(last)
                break
              case 'Escape':
                setActive(null)
                break
              default:
                return
            }
            e.preventDefault()
          }}
        >
          {series.map((point, i) => (
            <div key={point.period} className={i === active ? 'bar-pair inspecting' : 'bar-pair'}>
              {[audience, posts].map((k) => (
                <i key={k} className={k} style={{ height: (point[k] / top) * 100 + '%' }} />
              ))}
            </div>
          ))}
        </div>
        {Array.from({ length: labels }, (_, i) => {
          const index = labels === 1 ? 0 : Math.round((i * last) / (labels - 1))
          return (
            <span className="x-label" key={index} style={{ left: position(index) }}>
              {label(series[index].period, true)}
            </span>
          )
        })}
        {active !== null && (
          <div
            className="tooltip"
            role="tooltip"
            style={{ left: 'clamp(68px, ' + position(selected) + ', 100% - 77px)' }}
          >
            <strong>{label(row.period)}</strong>
            <span>
              <i className={audience} />
              {names[audience]} <b>{value}</b>
            </span>
            <span>
              <i className={posts} />
              {names[posts]} <b>{number(row[posts])}</b>
            </span>
          </div>
        )}
      </div>
      <p className="chart-note">
        <Info size={14} />
        {!firstView
          ? 'Waiting for the first tracked visit.'
          : firstView >= series[0].period
            ? 'First tracked visit around ' + label(firstView) + ' on ' + day(firstView, true) + '.'
            : showPeople
              ? 'Browsers count once per ' + (hourly ? 'hour' : 'day') + ' and once overall.'
              : 'Page loads and new gifts, including gifts later removed.'}
      </p>
    </section>
  )
}

export function Participation({ report }: { report: Report }) {
  const { visitors, converted, contributors } = report.totals
  const fraction = visitors ? converted / visitors : 0
  return (
    <section className="panel participation" aria-labelledby="participation-title">
      <h2 id="participation-title">Participation</h2>
      <div className="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="track" cx="60" cy="60" r="53" />
          <circle
            className="progress"
            cx="60"
            cy="60"
            r="53"
            pathLength="100"
            strokeDasharray={fraction * 100 + ' 100'}
          />
        </svg>
        <strong>{visitors ? percent(fraction) : '—'}</strong>
        <span>added tech</span>
      </div>
      <div className="participation-line">
        <i className="contributors" />
        Added tech <b>{number(converted)}</b>
      </div>
      <div className="participation-line">
        <i className="only" />
        Viewed only <b>{number(visitors - converted)}</b>
      </div>
      <p>
        {contributors > converted
          ? number(contributors - converted) +
            (contributors - converted === 1 ? ' contributor had' : ' contributors had') +
            ' no tracked view.'
          : visitors
            ? 'Based on ' + number(visitors) + ' tracked ' + (visitors === 1 ? 'visitor.' : 'visitors.')
            : 'No tracked visits in this period.'}
      </p>
    </section>
  )
}

const perPage = 7
export function Breakdown({ report }: { report: Report }) {
  const [page, setPage] = useState(0)
  const { series } = report
  const pages = Math.ceil(series.length / perPage)
  const end = series.length - page * perPage
  const rows = series.slice(Math.max(0, end - perPage), end).reverse()
  return (
    <section className="panel breakdown" aria-labelledby="breakdown-title">
      <div className="section-head">
        <h2 id="breakdown-title">Breakdown</h2>
        {pages > 1 && (
          <div className="pager">
            <span aria-live="polite">
              {page + 1} of {pages}
            </span>
            <button
              className="control"
              aria-label="More recent"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="control"
              aria-label="Earlier"
              disabled={page + 1 === pages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
      <table aria-labelledby="breakdown-title">
        <thead>
          <tr>
            <th scope="col">{report.range === 'today' ? 'Hour' : 'Date'}</th>
            <th scope="col">
              <span>Unique </span>visitors
            </th>
            <th scope="col">
              <span>Page </span>views
            </th>
            <th scope="col">Contributors</th>
            <th scope="col">
              Gifts<span> added</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.period}>
              <th scope="row">{label(row.period)}</th>
              <td>{measured(report, row.period) ? number(row.visitors) : '—'}</td>
              <td>{measured(report, row.period) ? number(row.views) : '—'}</td>
              <td>{number(row.contributors)}</td>
              <td>{number(row.gifts)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

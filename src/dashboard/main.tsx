import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Gift,
  LockKeyhole,
  LogOut,
  RefreshCw,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource-variable/space-grotesk'
import { isRange, ranges, type Report, type Range } from '../lib/analytics'
import { Activity, Breakdown, Participation } from './Activity'
import { dates, download, number, time } from './format'
import './dashboard.css'

const metrics = [
  ['visitors', 'Unique visitors', UsersRound],
  ['views', 'Page views', Eye],
  ['contributors', 'Contributors', UserRoundPlus],
  ['gifts', 'Gifts added', Gift],
] as const

function Brand() {
  return (
    <a href="/" className="brand">
      <img src="/gift.png" alt="" width="38" height="38" />
      Unboxed
    </a>
  )
}

function SignIn({ submit, busy, error }: { submit: (key: string) => void; busy: boolean; error: string }) {
  const [show, setShow] = useState(false)
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    submit(String(new FormData(form).get('key')).trim())
    form.reset()
    setShow(false)
  }
  return (
    <main className="gate">
      <div className="gate-card panel">
        <Brand />
        <h1>Tree analytics</h1>
        <p>Sign in with your private access key.</p>
        <form method="post" onSubmit={signIn}>
          <input type="hidden" name="username" autoComplete="username" value="Owner" />
          <label htmlFor="key">Access key</label>
          <div className="key-field">
            <input
              id="key"
              name="key"
              type={show ? 'text' : 'password'}
              required
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
            />
            <button type="button" aria-label={show ? 'Hide key' : 'Show key'} onClick={() => setShow(!show)}>
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? 'Signing in…' : 'Open dashboard'}
            <ArrowRight size={18} />
          </button>
        </form>
        <a href="/">
          Back to the tree <ArrowUpRight size={15} />
        </a>
      </div>
    </main>
  )
}

function Summary({ report }: { report: Report }) {
  return (
    <dl className="summary panel">
      {metrics.map(([key, title, Icon]) => (
        <div key={key} className={key}>
          <dt>
            <Icon size={18} />
            {title}
          </dt>
          <dd>
            {!report.firstView && (key === 'visitors' || key === 'views') ? '—' : number(report.totals[key])}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Definitions() {
  return (
    <details>
      <summary>
        How are these numbers counted? <ChevronDown size={16} />
      </summary>
      <p>
        Each browser with a recorded view counts as one <strong>unique visitor</strong>. Each visible tree
        page load adds a<strong> page view</strong>. Opening panels, reconnecting to live updates and using
        this dashboard add none. A dash means visit data was unavailable. Tracking skips browsers that block
        cookies or send Do Not Track or Global Privacy Control.
      </p>
      <p>
        Each browser that adds a gift counts as one <strong>contributor</strong>. The{' '}
        <strong>gifts added</strong> total includes each successful new post, even if removed later. Before
        tracking began, only gifts still on the tree could be counted. Edits and examples are excluded.
      </p>
      <p>
        <strong>Participation</strong> is the share of tracked visitors who also contributed during the
        selected period. Contributors without a recorded visit are excluded from this percentage. A browser
        counts once in the period total, even if it appears in several rows. Using a different device or
        clearing cookies can count someone again.
      </p>
    </details>
  )
}

function initialRange(): Range {
  const value = new URLSearchParams(location.search).get('range')
  return isRange(value) ? value : 'today'
}

function Dashboard() {
  const [report, setReport] = useState<Report>()
  const [range, setRange] = useState(initialRange)
  const [locked, setLocked] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)

  const request = useCallback(
    async (next: Range, action: 'read' | 'login' | 'logout' = 'read', key?: string) => {
      pending.current?.abort()
      const controller = new AbortController()
      pending.current = controller
      const options = {
        cache: 'no-store',
        credentials: 'same-origin',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
      } as const
      setBusy(true)
      setError('')
      try {
        if (action === 'logout') {
          const result = await fetch('/api/analytics', { ...options, method: 'DELETE' })
          if (!result.ok) throw new Error()
          setReport(undefined)
          setLocked(true)
          return
        }
        if (action === 'login') {
          const result = await fetch('/api/analytics', {
            ...options,
            method: 'POST',
            headers: { Authorization: 'Bearer ' + key },
          })
          if (result.status === 401) {
            setError('That key didn’t match. Please try again.')
            return
          }
          if (!result.ok) throw new Error()
        }
        const result = await fetch('/api/analytics?range=' + next, options)
        if (result.status === 401 || result.status === 403) {
          setReport(undefined)
          setLocked(true)
          if (action === 'login') setError('Allow cookies to open the dashboard.')
          return
        }
        if (!result.ok) throw new Error()
        const data: Report = await result.json()
        if (controller.signal.aborted) return
        setLocked(false)
        setRange(next)
        setReport(data)
        history.replaceState(null, '', location.pathname + (next === 'today' ? '' : '?range=' + next))
      } catch {
        if (!controller.signal.aborted)
          setError(
            action === 'logout'
              ? 'Couldn’t sign out. Try again when you’re online.'
              : 'Couldn’t reach the dashboard. Please try again.',
          )
      } finally {
        if (!controller.signal.aborted) {
          pending.current = null
          setBusy(false)
        }
      }
    },
    [],
  )

  useEffect(() => {
    void request(initialRange())
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => {
      pending.current?.abort()
      window.removeEventListener('pageshow', restore)
    }
  }, [request])

  const ready = !!report
  useEffect(() => {
    if (!ready) return
    const refresh = () => {
      if (!document.hidden && !pending.current) void request(range)
    }
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [request, ready, range])

  if (locked) return <SignIn busy={busy} error={error} submit={(key) => void request(range, 'login', key)} />
  if (!report)
    return (
      <main className="gate">
        <div className="gate-card panel">
          <Brand />
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button className="primary" onClick={() => void request(range)}>
                Retry
              </button>
            </>
          ) : (
            <p role="status">Opening analytics…</p>
          )}
        </div>
      </main>
    )
  const periodKey = range === 'today' ? report.series[0].period : range
  return (
    <>
      <header>
        <nav className="wrap">
          <Brand />
          <span className="private">
            <LockKeyhole size={13} />
            Private
          </span>
          <a className="tree-link" href="/">
            View tree <ArrowUpRight size={16} />
          </a>
          <button className="sign-out" disabled={busy} onClick={() => void request(range, 'logout')}>
            <LogOut size={16} />
            Sign out
          </button>
        </nav>
      </header>
      <main className="wrap">
        <div className="hero">
          <div className="landscape" aria-hidden="true">
            <img src="/moon.png" alt="" className="moon" />
            <div className="evergreen">
              <img src="/tree.png" alt="" />
              <img src="/star.png" alt="" />
            </div>
          </div>
          <h1>Tree analytics</h1>
          <p>
            <CalendarDays size={15} />
            {dates(report)}
            <span>Newfoundland time</span>
          </p>
        </div>
        <div className="toolbar">
          <div className="switch" role="group" aria-label="Date range">
            {(Object.keys(ranges) as Range[]).map((key) => (
              <button key={key} aria-pressed={key === range} onClick={() => void request(key)}>
                {ranges[key]}
              </button>
            ))}
          </div>
          <div className="actions">
            <button
              className="refresh"
              aria-label="Refresh analytics"
              disabled={busy}
              title="Refresh now. Updates automatically every minute."
              onClick={() => void request(range)}
            >
              <RefreshCw size={15} />
              {busy ? 'Updating…' : 'Updated ' + time(report.generatedAt)}
            </button>
            <button className="control" onClick={() => download(report)}>
              <Download size={16} />
              Export CSV
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <Summary report={report} />
        <div className="charts">
          <Activity key={periodKey} report={report} />
          <Participation report={report} />
        </div>
        <Breakdown key={periodKey} report={report} />
        <Definitions />
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Dashboard />)

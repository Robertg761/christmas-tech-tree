import { createHmac, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { isRange } from '../src/lib/analytics.js'
import type { Metrics } from './metrics.js'
import { cookieValue, identity, sameOrigin, secureRequest } from './tree.js'

type Source = () => Metrics

function respond(res: ServerResponse, status: number, body?: object) {
  res.statusCode = status
  res.setHeader('Cache-Control', 'private, no-store, max-age=0')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Robots-Tag', 'noindex')
  if (body) res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(body && JSON.stringify(body))
}

// Derive the owner and time on the server. Visits don't create a second cookie.
export async function visit(req: IncomingMessage, res: ServerResponse, source: Source) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return respond(res, 405)
  }
  if (!sameOrigin(req)) return respond(res, 403)
  const page = req.headers['x-page-id']
  if (
    typeof page !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(page)
  )
    return respond(res, 400)
  const { me, current } = identity(req, res)
  // Deployment screenshots run the real app, including its live stream.
  // Ignore the per-build host as well as automated browsers on public aliases.
  if (
    !current ||
    process.env.VERCEL_ENV === 'preview' ||
    (process.env.VERCEL_URL && req.headers.host === process.env.VERCEL_URL) ||
    req.headers['sec-gpc'] === '1' ||
    req.headers.dnt === '1' ||
    /bot\b|crawler|spider|preview|slurp|lighthouse|headless|phantomjs/i.test(req.headers['user-agent'] ?? '')
  )
    return respond(res, 204)
  try {
    await source().recordView(me, page, Date.now())
    return respond(res, 204)
  } catch {
    console.warn('Unable to record tree visit.')
    return respond(res, 503)
  }
}

const lifetime = 24 * 60 * 60
function matches(actual: string, expected: string) {
  const a = Buffer.from(actual)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

// The public tree's editing cookie grants no dashboard access. A separate,
// expiring session lets the browser discard the access key after sign-in.
export async function dashboard(
  req: IncomingMessage,
  res: ServerResponse,
  source: Source,
  key: string | undefined,
) {
  if (!sameOrigin(req)) return respond(res, 403)
  const secure = secureRequest(req)
  const cookie = (secure ? '__Host-' : '') + 'unboxed-dashboard'
  function session(value: string, age: number) {
    res.setHeader(
      'Set-Cookie',
      cookie +
        '=' +
        value +
        '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
        age +
        (secure ? '; Secure' : ''),
    )
    return respond(res, 204)
  }
  if (req.method === 'DELETE') return session('', 0)
  if (!key || key.length < 32) return respond(res, 503, { error: 'Dashboard access is not configured.' })
  const token = (expires: string) =>
    expires +
    '.' +
    createHmac('sha256', key)
      .update('dashboard/' + expires)
      .digest('base64url')
  if (req.method === 'POST') {
    if (!matches(req.headers.authorization ?? '', 'Bearer ' + key)) return respond(res, 401)
    return session(token(String(Date.now() + lifetime * 1000)), lifetime)
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST, DELETE')
    return respond(res, 405)
  }
  const value = cookieValue(req, cookie) ?? ''
  const expires = value.split('.')[0]
  if (!/^\d{13}$/.test(expires) || Number(expires) <= Date.now() || !matches(value, token(expires)))
    return respond(res, 401)
  const range = new URL(req.url || '/', 'http://localhost').searchParams.get('range') ?? 'today'
  if (!isRange(range)) return respond(res, 400)
  try {
    return respond(res, 200, await source().report(range, Date.now()))
  } catch {
    console.warn('Unable to load tree analytics.')
    return respond(res, 503, { error: 'Couldn’t load analytics. Please try again.' })
  }
}

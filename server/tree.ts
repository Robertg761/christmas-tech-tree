import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Problem } from './store.js'
import { fields, validate } from './validate.js'
import { batch, pageSize, type Command, type Repository } from './repository.js'
import { newest } from '../src/lib/updates.js'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const maxRequest = 32 * 1024

const digest = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)

export const secureRequest = (req: IncomingMessage) =>
  !!process.env.VERCEL || req.headers['x-forwarded-proto'] === 'https'

export function sameOrigin(req: IncomingMessage) {
  const { origin, host } = req.headers
  const site = req.headers['sec-fetch-site']
  return (
    (!origin || origin === 'https://' + host || (!secureRequest(req) && origin === 'http://' + host)) &&
    (!site || site === 'same-origin')
  )
}

export function cookieValue(req: IncomingMessage, cookieName: string) {
  return req.headers.cookie
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1)
}

export function identity(req: IncomingMessage, res: ServerResponse) {
  const secure = secureRequest(req)
  const cookieName = (secure ? '__Host-' : '') + 'unboxed'
  const cookie = cookieValue(req, cookieName)
  const current = cookie && /^[a-f0-9]{64}$/.test(cookie) ? cookie : null
  const session = current ?? randomBytes(32).toString('hex')
  const me = digest('owner/' + session)
  if (!current && (req.method === 'GET' || req.method === 'HEAD'))
    res.setHeader(
      'Set-Cookie',
      cookieName +
        '=' +
        session +
        '; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax' +
        (secure ? '; Secure' : ''),
    )

  return { me, secure, current: !!current }
}

export function cursor(req: IncomingMessage) {
  const after = new URL(req.url || '/', 'http://localhost').searchParams.get('after')
  if (after === null) return undefined
  const n = Number(after)
  if (!Number.isSafeInteger(n) || n < 0) throw new Problem(400, 'Invalid tree revision.')
  return n
}

async function getBody(req: IncomingMessage) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new Problem(415, 'Send device details as JSON.')
  }
  if (Number(req.headers['content-length']) > maxRequest)
    throw new Problem(413, 'Those device details are too long.')
  const parts: Buffer[] = []
  let size = 0
  for await (const part of req) {
    const bytes = Buffer.from(part)
    size += bytes.length
    if (size > maxRequest) throw new Problem(413, 'Those device details are too long.')
    parts.push(bytes)
  }
  try {
    return fields(JSON.parse(Buffer.concat(parts).toString('utf-8')))
  } catch {
    throw new Problem(400, 'Check the device details and try again.')
  }
}

export async function handle(req: IncomingMessage, res: ServerResponse, store: Repository) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  const json = (status: number, data: object) => {
    res.statusCode = status
    res.end(JSON.stringify(data))
  }
  try {
    const method = req.method

    const { me, current } = identity(req, res)
    if (method === 'GET' || method === 'HEAD') {
      const after = cursor(req) ?? 0
      const rows = await store.changes(after, pageSize + 1)
      const data = batch(rows.slice(0, pageSize), after)
      data.devices.sort(newest)
      return json(200, { ...data, more: rows.length > pageSize, me })
    }
    if (!['POST', 'PUT', 'DELETE'].includes(method ?? '')) {
      res.setHeader('Allow', 'GET, HEAD, POST, PUT, DELETE')
      throw new Problem(405, 'Method not allowed.')
    }
    if (!sameOrigin(req)) {
      throw new Problem(403, 'Open the tree directly to make changes.')
    }
    if (!current) throw new Problem(401, 'Allow cookies and refresh the tree to save your tech.')
    const body = await getBody(req)
    const details = method !== 'DELETE' ? validate(body.device) : null
    const id = body.id ?? (method === 'POST' ? randomUUID() : '')
    if (typeof id !== 'string' || !uuid.test(id)) throw new Problem(400, 'Invalid device ID.')
    const address = String(
      req.headers['x-vercel-forwarded-for'] ||
        req.headers['x-forwarded-for'] ||
        req.socket.remoteAddress ||
        'local',
    ).split(',')[0]

    const result = await store.write({
      method: method as Command['method'],
      id,
      owner: me,
      ip: address,
      details,
      updatedAt: body.updatedAt,
    })
    return json(method === 'POST' ? 201 : 200, result)
  } catch (error) {
    if (error instanceof Problem) return json(error.status, { error: error.message })
    console.error('Tree store operation failed:', error instanceof Error ? error.name : 'unknown error')
    return json(503, { error: 'Couldn’t reach the tree. Check your connection and try again.' })
  }
}

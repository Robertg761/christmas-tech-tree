import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Device, TreeState } from '../src/lib/devices.js'
import { modify, Problem, type Store, type Tree } from './store.js'
import { fields, validate } from './validate.js'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const maxRequest = 32 * 1024
const tenMinutes = 600_000
const digest = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)

function limit(tree: Tree, ip: string, time: number) {
  // This short-lived bucket never records a raw visitor address.
  const key = createHmac('sha256', tree.salt).update(ip).digest('hex').slice(0, 24)
  tree.activity = tree.activity.filter((item) => item.time > time - tenMinutes)
  if (tree.activity.filter((item) => item.key === key).length >= 70)
    throw new Problem(429, 'A lot of changes came in at once. Please try again in a few minutes.')
  tree.activity.push({ key, time })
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

export async function handle(req: IncomingMessage, res: ServerResponse, store: Store) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  const json = (status: number, data: object) => {
    res.statusCode = status
    res.end(JSON.stringify(data))
  }
  try {
    const method = req.method
    const secure = !!process.env.VERCEL || req.headers['x-forwarded-proto'] === 'https'
    const cookieName = (secure ? '__Host-' : '') + 'unboxed'
    const cookie = req.headers.cookie
      ?.split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith(cookieName + '='))
      ?.slice(cookieName.length + 1)
    const current = cookie && /^[a-f0-9]{64}$/.test(cookie) ? cookie : null
    const session = current ?? randomBytes(32).toString('hex')
    const me = digest('owner/' + session)
    if (method === 'GET' || method === 'HEAD') {
      const { tree } = await store.read()
      if (!current)
        res.setHeader(
          'Set-Cookie',
          cookieName +
            '=' +
            session +
            '; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax' +
            (secure ? '; Secure' : ''),
        )
      return json(200, { devices: tree.devices, me } satisfies TreeState)
    }
    if (!['POST', 'PUT', 'DELETE'].includes(method ?? '')) {
      res.setHeader('Allow', 'GET, HEAD, POST, PUT, DELETE')
      throw new Problem(405, 'Method not allowed.')
    }
    const origin = req.headers.origin
    const host = req.headers.host
    if (
      (origin && origin !== 'https://' + host && (secure || origin !== 'http://' + host)) ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
    ) {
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
    const result = await modify(store, (tree) => {
      const existing = tree.devices.find((entry) => entry.id === id)
      const now = Date.now()
      if (method === 'POST' && details) {
        if (existing) {
          if (existing.owner === me) return { device: existing }
          throw new Problem(409, 'Please reopen the form to get a new device ID.')
        }
        limit(tree, address, now)
        if (tree.devices.filter((t) => t.owner === me && now - t.createdAt < tenMinutes).length >= 15) {
          throw new Problem(429, 'You’ve added 15 devices. Wait a few minutes before sharing another.')
        }
        const device: Device = { ...details, owner: me, id, createdAt: now, updatedAt: now }
        tree.devices.unshift(device)
      } else {
        if (!existing) throw new Problem(404, 'This device has been removed.')
        if (existing.owner !== me)
          throw new Problem(403, 'Only the person who added this device can change it.')
        if (body.updatedAt !== existing.updatedAt)
          throw new Problem(409, 'This device changed. Refresh the tree before saving again.')
        limit(tree, address, now)
        if (method === 'DELETE') {
          tree.devices = tree.devices.filter((entry) => entry.id !== id)
          return { removed: id }
        }
        Object.assign(existing, details, { updatedAt: Math.max(existing.updatedAt + 1, now) })
      }
      // Keep the full public tree safely below a single serverless response.
      if (Buffer.byteLength(JSON.stringify(tree.devices)) > 3_500_000)
        throw new Problem(507, 'The tree is full. Please try again later.')
      return { device: tree.devices.find((entry) => entry.id === id)! }
    })
    return json(method === 'POST' ? 201 : 200, result)
  } catch (error) {
    if (error instanceof Problem) return json(error.status, { error: error.message })
    console.error('Tree store operation failed:', error instanceof Error ? error.name : 'unknown error')
    return json(503, { error: 'Couldn’t reach the tree. Check your connection and try again.' })
  }
}

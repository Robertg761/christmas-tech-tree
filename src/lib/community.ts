import { useCallback, useEffect, useRef, useState } from 'react'
import type { Device, GiftInput, TreeState } from './devices'
import { applyUpdate, type Update } from './updates'
import { recordPageView } from './visit'

export type Connection = 'connecting' | 'live' | 'retrying' | 'offline'
type Snapshot = Update & { me: string }
async function request<T>(payload?: { method: string; body: object }, after?: number): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/tree' + (after === undefined ? '' : '?after=' + after), {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(20000),
      ...(payload && {
        method: payload.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload.body),
      }),
    })
  } catch {
    throw new Error('Couldn’t connect. Check your internet and try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error || 'The tree isn’t responding. Please try again.')
  return data
}

export function useCommunity() {
  const [tree, setTree] = useState<TreeState>({ devices: [], me: null })
  const [connection, setConnection] = useState<Connection>('connecting')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const revision = useRef<number | undefined>(undefined)
  const pending = useRef(new Map<string, number>())
  const writing = useRef(false)
  const retry = useRef(() => {})
  const refresh = useCallback(() => retry.current(), [])

  useEffect(() => {
    let active = true
    let source: EventSource | undefined
    let timer: ReturnType<typeof setTimeout>
    let watch: ReturnType<typeof setTimeout>
    let generation = 0
    let attempts = 0

    function stop() {
      generation++
      clearTimeout(timer)
      clearTimeout(watch)
      source?.close()
      source = undefined
    }

    // Commit a complete snapshot or catch-up in one render. Don't advance
    // the cursor on a local save: another visitor may have saved just before us.
    function receive(data: Update, me: string) {
      if (!me || !Number.isSafeInteger(data.version)) throw new Error('Missing tree revision')
      const local = pending.current
      if (local.size) {
        const keep = (id: string) => (local.get(id) ?? 0) <= data.version
        data.devices = data.devices.filter((item) => keep(item.id))
        data.removed = data.removed.filter(keep)
        for (const [id, v] of local) if (v <= data.version) local.delete(id)
      }
      revision.current = data.version
      setTree((prev) => ({ devices: applyUpdate(prev.devices, data), me }))
      setLoading(false)
      setError('')
    }

    async function fallback() {
      stop()
      const token = generation
      setConnection(navigator.onLine ? 'retrying' : 'offline')
      try {
        let cursor = revision.current
        const reset = cursor === undefined
        const latest = new Map<string, Device>()
        const removed = new Set<string>()
        let page: Snapshot
        do {
          page = await request<Snapshot>(undefined, cursor)
          if (token !== generation || !active) return
          if (page.me) recordPageView()
          if (page.more && page.version <= (cursor ?? 0)) throw new Error('Invalid cursor')
          // A gift can change while the previous page is in flight.
          for (const d of page.devices) {
            latest.set(d.id, d)
            removed.delete(d.id)
          }
          for (const id of page.removed) {
            latest.delete(id)
            removed.add(id)
          }
          cursor = page.version
        } while (page.more)
        receive({ version: cursor, reset, devices: [...latest.values()], removed: [...removed] }, page.me)
      } catch (e) {
        if (token !== generation || !active) return
        setLoading(false)
        setConnection('offline')
        if (revision.current === undefined) setError((e as Error).message)
      }
      if (active && token === generation) {
        const delay = Math.min(12_000, 1200 * 2 ** Math.min(4, attempts++))
        timer = setTimeout(connect, delay + Math.random() * 450)
      }
    }
    function connect() {
      stop()
      if (!active || (document.hidden && revision.current !== undefined)) return
      if (typeof EventSource === 'undefined') {
        void fallback()
        return
      }
      const after = revision.current
      const stream = (source = new EventSource('/api/live' + (after === undefined ? '' : '?after=' + after)))
      let owner = ''
      let healthy = false
      let partial: Update | undefined
      function heartbeat(timeout = 36_000) {
        clearTimeout(watch)
        watch = setTimeout(() => {
          if (stream === source) void fallback()
        }, timeout)
      }
      heartbeat(12_000)
      stream.addEventListener('session', (e) => {
        if (stream !== source) return
        try {
          owner = JSON.parse(e.data).me
          if (owner) recordPageView()
          heartbeat()
        } catch {
          void fallback()
        }
      })
      stream.addEventListener('beat', () => {
        if (stream !== source) return
        healthy = !!owner && revision.current !== undefined
        heartbeat()
      })
      function reconnect() {
        if (stream !== source) return
        stop()
        timer = setTimeout(connect, 100 + Math.random() * 150)
      }
      stream.addEventListener('renew', reconnect)
      stream.onmessage = (e) => {
        if (stream !== source) return
        try {
          heartbeat()
          const data: Update = JSON.parse(e.data)
          if (partial) {
            partial.devices.push(...data.devices)
            partial.removed.push(...data.removed)
            partial.version = data.version
          } else partial = data
          if (data.more) return
          receive(partial, owner)
          partial = undefined
          attempts = 0
          setConnection('live')
        } catch {
          void fallback()
        }
      }
      stream.onerror = () => {
        if (stream !== source) return
        // Proxies sometimes close a healthy stream early. Resume using its
        // cursor once before falling back to a second HTTP request. A failed
        // connection with no heartbeat still gets the regular backoff.
        if (healthy && navigator.onLine) reconnect()
        else void fallback()
      }
    }
    retry.current = () => {
      if (!source || source.readyState !== EventSource.OPEN) connect()
    }
    const visibility = () => {
      if (document.hidden) stop()
      else connect()
    }
    const offline = () => {
      stop()
      setConnection('offline')
      setLoading(false)
    }
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) connect()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('offline', offline)
    window.addEventListener('online', connect)
    window.addEventListener('pagehide', stop)
    window.addEventListener('pageshow', restore)
    connect()
    return () => {
      active = false
      stop()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', connect)
      window.removeEventListener('pagehide', stop)
      window.removeEventListener('pageshow', restore)
    }
  }, [])

  async function write(method: string, body: object) {
    if (writing.current) throw new Error('A change is still being saved.')
    writing.current = true
    try {
      const result = await request<{ device?: Device; removed?: string; version: number }>({ method, body })
      const { device, removed, version } = result
      if ((revision.current ?? -1) < version) {
        pending.current.set(device?.id ?? removed!, version)
        const update = { devices: device ? [device] : [], removed: removed ? [removed] : [], version }
        setTree((prev) => ({ devices: applyUpdate(prev.devices, update), me: device?.owner ?? prev.me }))
      }
      setError('')
      return result
    } finally {
      writing.current = false
    }
  }
  async function save(details: GiftInput, id: string, previous?: Device) {
    const result = await write(previous ? 'PUT' : 'POST', {
      device: details,
      id,
      updatedAt: previous?.updatedAt,
    })
    return result.device!
  }
  async function remove(device: Device) {
    await write('DELETE', { id: device.id, updatedAt: device.updatedAt })
  }
  return { ...tree, loading, error, connection, refresh, save, remove }
}

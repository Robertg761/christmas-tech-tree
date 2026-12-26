import type { IncomingMessage, ServerResponse } from 'node:http'
import { batch, pageSize, type Change, type Repository, type Subscription } from './repository.js'
import { cursor, identity } from './tree.js'

type Visitor = {
  send: (frame: string) => void
  end: () => void
  after?: number
  waiting?: boolean
}

function frames(rows: Change[], after: number, reset = false) {
  const packets: string[] = []
  for (let start = 0; start < rows.length || !start; start += pageSize) {
    const chunk = rows.slice(start, start + pageSize)
    const data = batch(chunk, after)
    if (reset && !start) data.reset = true
    if (start + pageSize < rows.length) data.more = true
    packets.push('data: ' + JSON.stringify(data) + '\n\n')
    after = data.version
  }
  return packets
}

// Subscribe before taking the snapshot. While a read is running, notifications
// request another pass. A slow query cannot lose an intervening commit.
class Feed {
  visitors = new Set<Visitor>()
  private latest = new Map<string, Change>()
  private version = 0
  private source?: Subscription
  private reading = false
  private dirty = false
  private ready = false
  private snapshot?: string[]
  private timer?: ReturnType<typeof setInterval>
  private closed = false

  async start(store: Repository) {
    try {
      const source = await store.subscribe(this.wake, this.fail)
      if (this.closed) {
        source.close()
        return
      }
      this.source = source
      // A periodic check also detects a lost session or a silent proxy.
      this.timer = setInterval(this.wake, 30_000)
      this.wake()
    } catch {
      this.fail()
    }
  }
  close() {
    this.closed = true
    clearInterval(this.timer)
    this.source?.close()
    this.source = undefined
  }
  private fail = () => {
    if (this.closed) return
    for (const client of [...this.visitors]) client.end()
  }
  private wake = () => {
    this.dirty = true
    if (this.source && !this.reading && !this.closed) void this.sync(this.source)
  }
  private async sync(source: Subscription) {
    this.reading = true
    try {
      while (this.dirty && !this.closed) {
        this.dirty = false
        const changes = await source.read(this.version)
        if (this.closed) return
        if (this.ready && !changes.length && ![...this.visitors].some((visitor) => visitor.waiting)) continue
        const from = this.version
        for (const item of changes) {
          this.latest.delete(item.id)
          this.latest.set(item.id, item)
          this.version = item.version
        }
        if (changes.length) this.snapshot = undefined
        if (!this.ready) {
          this.ready = true
          for (const client of this.visitors) this.catchUp(client)
        } else {
          const update = changes.length ? frames(changes, from) : []
          for (const client of this.visitors) {
            if (client.waiting) this.catchUp(client)
            else for (const packet of update) client.send(packet)
          }
        }
      }
    } catch {
      this.fail()
    } finally {
      this.reading = false
    }
  }

  join(visitor: Visitor) {
    this.visitors.add(visitor)
    if (!this.ready) return
    // A reconnect may have observed a commit on a different instance before
    // this one's notification arrives. Read through the cursor before replay.
    if (visitor.after !== undefined && visitor.after > this.version) {
      visitor.waiting = true
      this.wake()
    } else this.catchUp(visitor)
  }

  private catchUp(visitor: Visitor) {
    visitor.waiting = false
    const after = visitor.after
    // The Map is ordered by last change, including deletions. Replaying just
    // the final state of each changed ID also handles edits during a disconnect.
    const events =
      after === undefined || after > this.version
        ? (this.snapshot ??= frames([...this.latest.values()], 0, true))
        : frames(
            after === this.version ? [] : [...this.latest.values()].filter((v) => v.version > after),
            after,
          )
    for (const packet of events) visitor.send(packet)
  }
}

export function liveHandler(store: Repository) {
  let current: Feed | undefined
  return async function live(req: IncomingMessage, res: ServerResponse) {
    if (req.method !== 'GET') {
      res.statusCode = 405
      res.end()
      return
    }
    let after: number | undefined
    try {
      after = cursor(req)
    } catch {
      res.statusCode = 400
      res.end()
      return
    }
    const { me } = identity(req, res)
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'private, no-store, no-transform')
    res.setHeader('X-Accel-Buffering', 'no')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const feed = (current ??= new Feed())
    await new Promise<void>((resolve) => {
      let done = false
      let paused = false
      const pending: string[] = []
      function flush() {
        paused = false
        while (pending.length && !paused && !done) {
          if (res.destroyed || res.writableEnded) return end()
          if (res.write(pending.shift()!) === false) {
            paused = true
            res.once('drain', flush)
          }
        }
      }
      function send(frame: string) {
        if (done) return
        // Queue references to shared, pre-encoded frames. A slow reader must
        // neither delay the rest of the tree nor buffer an unbounded stream.
        if (pending.length >= 512) return end()
        pending.push(frame)
        if (!paused) flush()
      }
      function end() {
        if (done) return
        done = true
        res.off('drain', flush)
        pending.length = 0
        clearInterval(heart)
        clearTimeout(lifetime)
        feed.visitors.delete(visitor)
        if (!feed.visitors.size) {
          feed.close()
          if (current === feed) current = undefined
        }
        if (!res.destroyed && !res.writableEnded) res.end()
        resolve()
      }
      const visitor: Visitor = { send, end, after }
      const heart = setInterval(() => send('event: beat\ndata: 1\n\n'), 15_000)
      // Rotate ahead of the function deadline. Jitter avoids reconnect bursts.
      const lifetime = setTimeout(
        () => {
          send('event: renew\ndata: 1\n\n')
          end()
        },
        (232 + Math.random() * 32) * 1000,
      )
      res.once('close', end)
      res.once('error', end)
      const first = !feed.visitors.size
      send('event: session\ndata: ' + JSON.stringify({ me }) + '\n\n')
      if (done) return
      feed.join(visitor)
      if (first) void feed.start(store)
    })
  }
}

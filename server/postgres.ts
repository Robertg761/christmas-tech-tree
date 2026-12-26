import { Client, Pool, type PoolClient } from 'pg'
import type { Device } from '../src/lib/devices.js'
import {
  addressKey,
  decide,
  windowMs,
  type Change,
  type Command,
  type Repository,
  type Saved,
} from './repository.js'

export function connection(value: string) {
  const url = new URL(value)
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    url.searchParams.set('sslmode', 'verify-full')
  return {
    connectionString: url.href,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    query_timeout: 16_000,
  }
}

async function read(db: Client | Pool | PoolClient, after: number, limit: number | null = null) {
  const result = await db.query<Change>(
    'SELECT id, revision::float8 AS version, gift AS device FROM unboxed.gifts WHERE revision > $1 ORDER BY revision LIMIT $2',
    [after, limit],
  )
  return result.rows
}

async function save(db: PoolClient, input: Command): Promise<Saved> {
  // Serialise just the commit path. Sequence numbers alone can be committed
  // out of order, causing another viewer to skip an earlier, slower write.
  const head = await db.query(
    'SELECT salt,revision::float8 AS version FROM unboxed.head WHERE singleton FOR UPDATE',
  )
  const { salt, version: previous } = head.rows[0]
  const now = Date.now()
  const since = now - windowMs
  const bucket = addressKey(input.ip, salt)
  const {
    rows: [record],
  } = await db.query(
    `SELECT (SELECT gift FROM unboxed.gifts WHERE id=$1) AS item,
         (SELECT revision::float8 FROM unboxed.gifts WHERE id=$1) AS revision,
         (SELECT count(*)::int FROM unboxed.gifts
           WHERE gift IS NOT NULL AND gift->>'owner'=$2 AND (gift->>'createdAt')::bigint>$3) AS recent,
         (SELECT count(*)::int FROM unboxed.activity WHERE bucket=$4 AND at_ms>$3) AS hits`,
    [input.id, input.owner, since, bucket],
  )
  const current: Device | undefined = record.item ?? undefined
  const device = decide(input, current, record.recent, record.hits, now)
  if (device && device === current) return { device, version: record.revision }

  const version = previous + 1
  await db.query(
    `WITH advance AS (UPDATE unboxed.head SET revision=$1 WHERE singleton),
       expire AS (DELETE FROM unboxed.activity WHERE at_ms <= $2),
       throttle AS (INSERT INTO unboxed.activity(bucket,at_ms) VALUES($3,$4)),
       save AS (INSERT INTO unboxed.gifts(id,revision,gift) VALUES($5,$1,$6)
          ON CONFLICT(id) DO UPDATE SET revision=excluded.revision, gift=excluded.gift)
     SELECT pg_notify('unboxed_changes',$1::bigint::text)`,
    [version, since, bucket, now, input.id, device],
  )
  return device ? { device, version } : { removed: input.id, version }
}

export function postgresRepository(
  pooled: string,
  direct: string,
): Repository & { end: () => Promise<void> } {
  const pool = new Pool({ ...connection(pooled), max: 4, idleTimeoutMillis: 5000, allowExitOnIdle: true })
  pool.on('error', () => console.warn('An idle Postgres connection closed.'))
  return {
    changes: (after, limit) => read(pool, after, limit),
    async write(input) {
      const db = await pool.connect()
      try {
        await db.query('BEGIN')
        const result = await save(db, input)
        await db.query('COMMIT')
        return result
      } catch (error) {
        await db.query('ROLLBACK').catch(() => {})
        throw error
      } finally {
        db.release()
      }
    },
    async subscribe(changed, failed) {
      // LISTEN is session-scoped. One direct connection serves all the
      // concurrent EventSource requests on this function instance.
      const db = new Client(connection(direct))
      let stopped = false
      const fail = () => {
        if (!stopped) failed()
      }
      const close = () => {
        if (stopped) return
        stopped = true
        void db.end().catch(() => {})
      }
      db.on('error', fail)
      db.on('end', fail)
      db.on('notification', changed)
      try {
        await db.connect()
        await db.query('LISTEN unboxed_changes')
        return { read: (after) => read(db, after), close }
      } catch (error) {
        close()
        throw error
      }
    },
    end: () => pool.end(),
  }
}

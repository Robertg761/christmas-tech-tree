import { readFile } from 'node:fs/promises'
import { Client } from 'pg'
import { connection } from '../server/postgres.ts'
import type { Device } from '../src/lib/devices.ts'

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!url) throw new Error('Set a Postgres connection URL first.')
const db = new Client(connection(url))
try {
  await db.connect()
  await db.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
  // An explicit one-time import preserves the original public IDs, cookie
  // owners and timestamps. Re-running never overwrites newer rows or deletions.
  if (process.argv.includes('--import-original')) {
    const response = await fetch('https://christmas-tech-tree.vercel.app/api/tree', { cache: 'no-store' })
    if (!response.ok) throw new Error('Could not read the original production tree.')
    const original = await response.json()
    if (original.version !== undefined || !Array.isArray(original.devices))
      throw new Error('Expected a pre-migration snapshot.')
    const gifts: Device[] = original.devices
    await db.query('BEGIN')
    const head = await db.query('SELECT revision FROM unboxed.head WHERE singleton FOR UPDATE')
    const before = Number(head.rows[0].revision)
    let next = before
    for (const d of gifts.slice().reverse()) {
      if (d.example) continue
      const result = await db.query(
        'INSERT INTO unboxed.gifts(id,revision,gift) VALUES ($1,$2,$3) ON CONFLICT(id) DO NOTHING',
        [d.id, next + 1, d],
      )
      if (result.rowCount) next++
    }
    if (next !== before) {
      await db.query('UPDATE unboxed.head SET revision=$1 WHERE singleton', [next])
      await db.query("SELECT pg_notify('unboxed_changes',$1)", [String(next)])
    }
    await db.query('COMMIT')
    console.log('Original gifts:', gifts.length, 'Imported:', next - before)
  }
  const count = await db.query('SELECT count(*)::int AS total FROM unboxed.gifts WHERE gift IS NOT NULL')
  console.log('Postgres ready. Active gifts:', count.rows[0].total)
} catch (e) {
  console.error(
    'Database setup failed',
    e instanceof Error ? e.name : '',
    (e as { code?: string }).code || '',
  )
  process.exitCode = 1
} finally {
  await db.end()
}

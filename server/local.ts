import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { emptyTree, type Store, type Tree } from './store.js'

export function localDashboardKey() {
  if (process.env.ANALYTICS_KEY) return process.env.ANALYTICS_KEY
  const file = '.local-data/analytics-key.txt'
  if (!existsSync(file)) {
    mkdirSync('.local-data', { recursive: true })
    writeFileSync(file, randomBytes(32).toString('base64url'), { flag: 'wx', mode: 0o600 })
    console.log('Local dashboard key saved in ' + file)
  }
  return readFileSync(file, 'utf8').trim()
}

/** Development uses its own file. It never needs access to production data. */
export function fileStore(dir: string): Store {
  const file = join(dir, 'tree.json')
  function read() {
    if (!existsSync(file)) return { tree: emptyTree(), version: null }
    const raw = readFileSync(file, 'utf-8')
    return { tree: JSON.parse(raw) as Tree, version: createHash('sha256').update(raw).digest('hex') }
  }
  return {
    async read() {
      return read()
    },
    async commit(tree, version) {
      if (read().version !== version) return false
      mkdirSync(dir, { recursive: true })
      writeFileSync(file + '.tmp', JSON.stringify(tree), { mode: 0o600 })
      renameSync(file + '.tmp', file)
      return true
    },
  }
}

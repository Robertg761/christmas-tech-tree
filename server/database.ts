import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { emptyTree, type Store, type Tree } from './store.js'
import { snapshotRepository, type Repository } from './repository.js'
import { postgresRepository } from './postgres.js'

// Previews have their own private snapshot and no production DB credentials.
const path = 'preview/tree-v1.json'
const store: Store = {
  async read() {
    const result = await get(path, { access: 'private', useCache: false })
    if (!result) return { tree: emptyTree(), version: null }
    if (result.statusCode !== 200) throw new Error('Unexpected storage response')
    const tree = (await new Response(result.stream).json()) as Tree
    return { tree, version: result.blob.etag }
  },
  async commit(tree, version) {
    try {
      await put(path, JSON.stringify(tree), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        ...(version ? { ifMatch: version } : { allowOverwrite: false }),
      })
      return true
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false
      // Two simultaneous first posts may race to create the initial object.
      if (version === null && (await store.read()).version) return false
      throw error
    }
  },
}

let instance: Repository | undefined
export function database() {
  if (instance) return instance
  const { DATABASE_URL, DATABASE_URL_UNPOOLED, VERCEL_ENV } = process.env
  if (DATABASE_URL && DATABASE_URL_UNPOOLED)
    instance = postgresRepository(DATABASE_URL, DATABASE_URL_UNPOOLED)
  else if (VERCEL_ENV === 'preview') instance = snapshotRepository(store)
  else throw new Error('Postgres configuration missing.')
  return instance
}

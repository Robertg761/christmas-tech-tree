import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { handle } from '../server/tree.js'
import { emptyTree, type Store, type Tree } from '../server/store.js'

const path = process.env.VERCEL_ENV === 'production' ? 'production/tree-v1.json' : 'preview/tree-v1.json'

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

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await handle(req, res, store)
}

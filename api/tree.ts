import type { IncomingMessage, ServerResponse } from 'node:http'
import { handle } from '../server/tree.js'
import { database } from '../server/database.js'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await handle(req, res, database())
}

import type { IncomingMessage, ServerResponse } from 'node:http'
import { visit } from '../server/analytics.js'
import { database } from '../server/database.js'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await visit(req, res, () => database().metrics)
}

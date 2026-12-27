import type { IncomingMessage, ServerResponse } from 'node:http'
import { dashboard } from '../server/analytics.js'
import { database } from '../server/database.js'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await dashboard(req, res, () => database().metrics, process.env.ANALYTICS_KEY)
}

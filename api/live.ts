import type { IncomingMessage, ServerResponse } from 'node:http'
import { database } from '../server/database.js'
import { liveHandler } from '../server/live.js'

let stream: ReturnType<typeof liveHandler> | undefined
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  stream ??= liveHandler(database())
  await stream(req, res)
}

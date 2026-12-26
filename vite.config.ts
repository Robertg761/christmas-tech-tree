import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { handle } from './server/tree.ts'
import { fileStore } from './server/local.ts'
import { liveHandler } from './server/live.ts'
import { snapshotRepository } from './server/repository.ts'
import { postgresRepository } from './server/postgres.ts'

const testDb = process.env.TREE_TEST_DB
if (testDb && !['localhost', '127.0.0.1', '[::1]'].includes(new URL(testDb).hostname))
  throw new Error('Local tests require a loopback database.')
const local = testDb
  ? postgresRepository(testDb, testDb)
  : snapshotRepository(fileStore(process.env.TREE_DATA_DIR || '.local-data'))
const live = liveHandler(local)
function addApi(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/live', (req, res) => {
    void live(req, res)
  })
  server.middlewares.use('/api/tree', (req, res) => {
    void handle(req, res, local)
  })
}

export default defineConfig({
  plugins: [react(), { name: 'local-tree-api', configureServer: addApi, configurePreviewServer: addApi }],
  server: {
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/.local-data/**', '**/.vercel/**', '*.{crt,pem}'] },
  },
})

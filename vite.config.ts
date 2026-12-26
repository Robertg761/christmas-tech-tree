import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { handle } from './server/tree.ts'
import { fileStore } from './server/local.ts'

const local = fileStore(process.env.TREE_DATA_DIR || '.local-data')
function addApi(server: ViteDevServer | PreviewServer) {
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

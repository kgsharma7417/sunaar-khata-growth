import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { api } from './server/api.js'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'SUPERADMIN_EMAIL', 'SUPERADMIN_UID'])
  const mount = (server) => {
    server.middlewares.use(api(env, mode === 'integration'))
  }
  return {
    plugins: [react(), { name: 'demo-api', configureServer: mount, configurePreviewServer: mount }],
    server: {
      host: 'localhost',
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem}',
          '**/.git/**',
          '**/.demo/**',
          '**/*serviceAccount*.json',
          '**/*firebase-adminsdk*.json',
          '**/PROJECT_CONTEXT.md',
        ],
      },
      watch: { ignored: ['**/.demo/**'] },
    },
    preview: { host: 'localhost' },
  }
})

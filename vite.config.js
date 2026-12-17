import { defineConfig, loadEnv } from 'vite'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { api } from './server/api.js'
const headers = {
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'SUPERADMIN_EMAIL', 'SUPERADMIN_UID', 'GROWTH_BACKEND'])
  const mount = (server) => {
    if (mode !== 'integration' && env.GROWTH_BACKEND === 'pages') {
      server.config.logger.info('[Growth] Using the shared Cloudflare account ledger.')
    } else if (mode !== 'integration' && env.VITE_FIREBASE_DEMO === 'true') {
      const localKey = join(homedir(), '.sunaar-khata', 'firebase-admin.json')
      const explicitKey = process.env.GOOGLE_APPLICATION_CREDENTIALS
      if (!explicitKey && existsSync(localKey)) {
        env.localAdminKey = localKey
      } else if (
        explicitKey
          ? !existsSync(explicitKey)
          : !process.env.APPDATA ||
            !existsSync(join(process.env.APPDATA, 'gcloud', 'application_default_credentials.json'))
      ) {
        server.config.logger.warn(
          explicitKey
            ? '[Firestore] GOOGLE_APPLICATION_CREDENTIALS points to a missing file. Check the path and restart Vite.'
            : '[Firestore] No local credentials found. Dashboard access requires Application Default Credentials or ~/.sunaar-khata/firebase-admin.json. Restart Vite after setup.',
        )
      }
    }
    server.middlewares.use(api(env, mode === 'integration'))
  }
  return {
    plugins: [react(), { name: 'accounts-api', configureServer: mount, configurePreviewServer: mount }],
    server: {
      host: 'localhost',
      headers,
      cors: false,
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem}',
          '**/.git/**',
          '**/.demo/**',
          '**/*.{log,sqlite,sqlite-wal,sqlite-shm,db,key}',
          '**/server/{api,permissions,ledger,session}.js',
          '**/functions/**',
          '**/cloudflare/**',
          '**/scripts/**',
          '**/vite.config.js',
          '**/*serviceAccount*.json',
          '**/*firebase-adminsdk*.json',
          '**/firebase-admin.json',
          '**/PROJECT_CONTEXT.md',
        ],
      },
      watch: { ignored: ['**/.demo/**'] },
    },
    preview: { host: 'localhost', headers, cors: false },
  }
})

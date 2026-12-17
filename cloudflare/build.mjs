import { writeFile } from 'node:fs/promises'
import { build, loadEnv } from 'vite'

// Cloudflare supplies the web app configuration. Do not read the local .env files.
const web = loadEnv('pages', 'cloudflare', ['VITE_FIREBASE_', 'VITE_COMMUNITY_URL'])
for (const field of ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'APP_ID']) {
  if (!web['VITE_FIREBASE_' + field]) throw new Error('Missing Firebase web setting ' + field)
}
await build({ mode: 'pages', envDir: 'cloudflare', envPrefix: ['VITE_FIREBASE_', 'VITE_COMMUNITY_URL'] })
await writeFile(
  'dist/_headers',
  `/*
  X-Content-Type-Options: nosniff
  Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex, nofollow
`,
)
// Only the API route needs a Pages Function. Keep all static content on Pages.
await writeFile(
  'dist/_routes.json',
  JSON.stringify({ version: 1, include: ['/api/account', '/api/demo'], exclude: [] }),
)
await writeFile('dist/404.html', '<!doctype html><title>Not found</title><a href="/">Sunaar Khata</a>')

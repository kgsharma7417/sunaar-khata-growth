import { writeFile } from 'node:fs/promises'
import { build } from 'vite'

// The Pages preview has no connection to the local Vite API or its credentials.
await build({ mode: 'pages', envFile: false })
await writeFile(
  'dist/_headers',
  `/*
  X-Content-Type-Options: nosniff
  Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex, nofollow
`,
)
// Hash routes work from index.html. Unknown paths, including /api/demo, must return 404.
await writeFile('dist/404.html', '<!doctype html><title>Not found</title><a href="/">Sunaar Khata</a>')

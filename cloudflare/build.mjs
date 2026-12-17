import { copyFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// The Pages preview has no connection to the local Vite API or its credentials.
await build({ mode: 'pages', envFile: false })
await copyFile('cloudflare/worker.js', 'dist/_worker.js')
await writeFile('dist/_routes.json', JSON.stringify({ version: 1, include: ['/*'], exclude: [] }))

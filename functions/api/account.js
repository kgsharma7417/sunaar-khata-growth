import { authenticate } from '../../cloudflare/auth.js'
import { imageLimit, validatePayload } from '../../server/images.js'
import { applyLive } from '../../cloudflare/live.js'
import { calculator, check, illustration } from '../../server/finance.js'
import { ownerAccess } from '../../server/permissions.js'

const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
const reply = (body, status = 200) => Response.json(body, { status, headers })
const inputErrors = new Set([
  'invalid',
  'limit',
  'duplicate',
  'reference',
  'reserve',
  'unavailable',
  'undecided',
  'mobile',
  'amount',
  'payer',
  'image',
  'sender',
  'duplicateImage',
  'reviewRequired',
  'reserved',
  'statement',
  'destination',
  'consent',
  'dob',
  'payout',
])

export async function onRequest({ request, env }) {
  try {
    const origin = request.headers.get('origin')
    const site = request.headers.get('sec-fetch-site')
    check(!origin || origin === new URL(request.url).origin, 'denied')
    check(!site || site === 'same-origin', 'denied')
    check(request.method === 'POST' && request.headers.get('content-type') === 'application/json', 'denied')
    const length = Number(request.headers.get('content-length'))
    check(length > 0 && length <= 8192 + imageLimit, 'image')
    const action = await request.json().catch(() => null)
    check(typeof action?.type === 'string')
    validatePayload(action, length)
    if (action.type === 'calculate') return reply(calculator(action))
    const identity = await authenticate(request, env)
    const rights = ownerAccess(action, identity, env)
    if (rights.canAdmin && !rights.admin) return reply({ redirect: 'admin' })
    if (action.type === 'illustration') return reply(illustration(action))
    return reply(await applyLive(env.GROWTH_DB, action, identity, rights))
  } catch (error) {
    const code = error.message
    const status = new Map([
      ['login', 401],
      ['denied', 403],
      ['stale', 409],
    ]).get(code)
    if (status || inputErrors.has(code)) return reply({ error: code }, status || 400)
    return reply({ error: 'connection' }, 503)
  }
}

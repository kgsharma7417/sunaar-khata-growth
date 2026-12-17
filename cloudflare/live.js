import { update } from '../server/session.js'
import { check } from '../server/finance.js'
import { createHash } from 'node:crypto'

// Stable positions are append-only. All collections except users are newest first.
const fields = ['users', 'payments', 'requests', 'events', 'rounds', 'items', 'reserves', 'audit']
function restore(rows) {
  if (!rows.length) return null
  const state = { accounts: {} }
  for (const { kind, position, payload } of rows) {
    const value = JSON.parse(payload)
    if (kind === 'meta') Object.assign(state, value)
    else if (kind === 'account') state.accounts[value.key] = value.id
    else (state[kind] ||= [])[position] = value
  }
  for (const field of fields) {
    state[field] ||= []
    if (field !== 'users') state[field].reverse()
  }
  check(state.live === true && Number.isSafeInteger(state.revision), 'connection')
  return state
}

function changes(state, rows) {
  const before = new Map(rows.map((row) => [row.kind + row.position, row.payload]))
  const delta = []
  function add(kind, position, value) {
    const payload = JSON.stringify(value)
    if (before.get(kind + position) !== payload) delta.push([kind, position, payload])
  }
  add('meta', 0, {
    live: true,
    date: state.date,
    revision: state.revision,
    ...(state.businessAccount ? { businessAccount: state.businessAccount } : {}),
  })
  Object.entries(state.accounts || {}).forEach(([key, id], index) => add('account', index, { key, id }))
  for (const field of fields) {
    const list = state[field]
    list.forEach((item, i) => add(field, field === 'users' ? i : list.length - 1 - i, item))
  }
  return delta
}

// The revision predicate is evaluated once before any writes. A concurrent
// action either commits the entire change (including its audit row), or none.
const write = `WITH pending AS MATERIALIZED (
 SELECT value FROM json_each(?)
 WHERE COALESCE((SELECT json_extract(payload, '$.revision') FROM growth_records WHERE kind='meta' AND position=0), -1) = ?
)
INSERT INTO growth_records(kind, position, payload)
 SELECT json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]') FROM pending WHERE true
 ON CONFLICT(kind,position) DO UPDATE SET payload=excluded.payload`.replace(/\s+/g, ' ')

export async function applyLive(db, action, identity, rights) {
  if (action.type === 'load' && action.viewer && Number.isSafeInteger(action.since)) {
    const meta = await db
      .prepare("SELECT payload FROM growth_records WHERE kind='meta' AND position=0")
      .first()
    const current = meta && JSON.parse(meta.payload)
    if (
      current?.revision === action.since &&
      current.date === new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
    ) {
      if (rights.admin) check(action.viewer === 'owner', 'denied')
      else {
        const key = createHash('sha256').update(identity.uid).digest('hex')
        const match = await db
          .prepare(
            "SELECT payload FROM growth_records WHERE kind='account' AND json_extract(payload,'$.key')=?",
          )
          .bind(key)
          .first()
        check(match && JSON.parse(match.payload).id === action.viewer, 'denied')
      }
      return { unchanged: true }
    }
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const { results } = await db
      .prepare(
        "SELECT kind, position, payload FROM growth_records WHERE kind <> 'image' ORDER BY kind, position",
      )
      .all()
    const saved = restore(results)
    const revision = saved?.revision ?? -1
    const { state, result, readImage, upload } = update(saved, action, identity, rights, true)
    if (readImage) {
      const row = await db
        .prepare("SELECT payload FROM growth_records WHERE kind='image' AND position=?")
        .bind(readImage)
        .first()
      check(row, 'connection')
      return JSON.parse(row.payload)
    }
    if (!state) return result
    const delta = changes(state, results)
    if (upload) delta.push(['image', upload.position, JSON.stringify({ image: upload.image })])
    const written = await db.prepare(write).bind(JSON.stringify(delta), revision).run()
    if (written.meta.changes === delta.length) return result
    if (action.type !== 'load') break
  }
  throw new Error('stale')
}

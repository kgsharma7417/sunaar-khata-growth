import { update } from '../server/session.js'

// Concurrent confirmations cannot overwrite a newer ledger. Only reads may be retried.
export async function applyAction(db, action, identity, rights) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await db.prepare('SELECT revision, value FROM demo_ledger WHERE id = 1').first()
    const { state, result } = update(row && JSON.parse(row.value), action, identity, rights)
    if (!state) return result
    const value = JSON.stringify(state)
    const statement = row
      ? db
          .prepare('UPDATE demo_ledger SET revision = ?, value = ? WHERE id = 1 AND revision = ?')
          .bind(state.revision, value, row.revision)
      : db
          .prepare('INSERT OR IGNORE INTO demo_ledger (id, revision, value) VALUES (1, ?, ?)')
          .bind(state.revision, value)
    const written = await statement.run()
    if (written.meta.changes === 1) return result
    if (action.type !== 'load') break
  }
  throw new Error('stale')
}

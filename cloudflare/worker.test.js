import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import worker from './worker.js'

test('private Pages preview protects HTML and static assets and never forwards credentials', async () => {
  const authorization = 'Basic ' + Buffer.from('demo:' + randomUUID()).toString('base64')
  const env = {
    PREVIEW_AUTH_SHA256: createHash('sha256').update(authorization).digest('hex'),
    ASSETS: {
      fetch(request) {
        assert.equal(request.headers.has('authorization'), false)
        return new Response('preview')
      },
    },
  }
  const get = (path, header = '', bindings = env) =>
    worker.fetch(new Request('https://example.test' + path, { headers: { authorization: header } }), bindings)
  assert.equal((await get('/', authorization, {})).status, 503)
  for (const path of ['/', '/index.html', '/assets/app.js', '/coins.png', '/mark.svg', '/unknown']) {
    assert.equal((await get(path)).status, 401)
    assert.equal((await get(path, 'Basic wrong')).status, 401)
    const result = await get(path, authorization)
    assert.equal(result.status, 200)
    assert.match(result.headers.get('cache-control'), /no-store/)
  }
  assert.equal((await get('/api/demo', authorization)).status, 404)
})

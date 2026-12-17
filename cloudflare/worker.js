const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  'Referrer-Policy': 'no-referrer',
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.protocol !== 'https:') {
      url.protocol = 'https:'
      return Response.redirect(url.href, 308)
    }
    const expected = env.PREVIEW_AUTH_SHA256
    if (!/^[a-f0-9]{64}$/.test(expected ?? ''))
      return new Response('Private preview unavailable', { status: 503, headers: privateHeaders })

    const auth = request.headers.get('Authorization') || ''
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(auth))
    const actual = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
    if (!auth.startsWith('Basic ') || actual !== expected)
      return new Response('Private preview', {
        status: 401,
        headers: { ...privateHeaders, 'WWW-Authenticate': 'Basic realm="Sunaar Khata private preview"' },
      })
    if (url.pathname.startsWith('/api/') || !['GET', 'HEAD'].includes(request.method))
      return new Response('API unavailable in preview', { status: 404, headers: privateHeaders })

    const response = await env.ASSETS.fetch(new Request(request.url, { method: request.method }))
    const result = new Response(response.body, response)
    for (const [name, value] of Object.entries(privateHeaders)) result.headers.set(name, value)
    return result
  },
}

export function onRequest() {
  return Response.json(
    { error: 'retired' },
    { status: 410, headers: { 'Cache-Control': 'private, no-store' } },
  )
}

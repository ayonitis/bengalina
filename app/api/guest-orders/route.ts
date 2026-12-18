import { CheckoutError, createGuestOrder, findGuestOrder } from '../../../server/db/guest-orders'

const headers = { 'Cache-Control': 'private, no-store' }
function reply(body: object, status = 200) {
  return Response.json(body, { status, headers })
}

export async function POST(request: Request) {
  if (process.env.BENGALINA_CATALOGUE_SOURCE !== 'postgres' || process.env.NODE_ENV === 'production') {
    return reply({ error: 'Guest orders are unavailable.' }, 404)
  }
  const host = request.headers.get('host') ?? ''
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/.test(host)
    || request.headers.get('origin') !== 'http://' + host
    || request.headers.get('content-type')?.split(';', 1)[0]?.trim() !== 'application/json') {
    return reply({ error: 'Invalid request.' }, 403)
  }
  try {
    const reader = request.body?.getReader()
    if (!reader) return reply({ error: 'Invalid request.' }, 400)
    let size = 0
    let body = ''
    const decoder = new TextDecoder()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 16_384) {
        await reader.cancel()
        return reply({ error: 'Invalid request.' }, 413)
      }
      body += decoder.decode(value, { stream: true })
    }
    let data
    try { data = JSON.parse(body + decoder.decode()) } catch { return reply({ error: 'Invalid request.' }, 400) }
    if (data?.operation === 'place') return reply(await createGuestOrder(data), 201)
    if (data?.operation === 'lookup') {
      const receipt = await findGuestOrder(data)
      return receipt ? reply(receipt) : reply({ error: 'No order matched that reference and access key.' }, 404)
    }
    return reply({ error: 'Invalid request.' }, 400)
  } catch (error) {
    return error instanceof CheckoutError
      ? reply({ error: error.message }, error.status)
      : reply({ error: 'Guest orders are temporarily unavailable.' }, 503)
  }
}

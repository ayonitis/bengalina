import { OrderOperationError, type createAdminOrders } from './admin-orders.ts'

type Operations = Pick<ReturnType<typeof createAdminOrders>, 'list' | 'transition'>
const response = (payload: object, status = 200) => Response.json(payload, {
  status, headers: { 'Cache-Control': 'private, no-store' },
})

export function adminOrderHandlers(operations: Operations | null) {
  async function dispatch(request: Request) {
    const cookies = request.headers.get('cookie')?.split(';').map(item => item.trim()) ?? []
    const handles = cookies.filter(item => item.startsWith('__Host-bengalina-owner='))
    if (handles.length !== 1) return response({ error: 'Owner authorization is required.' }, 403)
    if (!operations) return response({ error: 'Owner verification is unavailable.' }, 503)
    const handle = handles[0].slice('__Host-bengalina-owner='.length)
    try {
      if (request.method === 'GET') return response({ orders: await operations.list(handle) })
      const host = request.headers.get('host') ?? ''
      const origin = request.headers.get('origin')
      if (!origin || (origin !== 'https://' + host && !(
        /^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host) && origin === 'http://' + host
      )) || request.headers.get('content-type')?.split(';', 1)[0]?.trim() !== 'application/json') {
        return response({ error: 'Invalid order request.' }, 403)
      }
      let body
      try {
        const reader = request.body?.getReader()
        if (!reader) return response({ error: 'Invalid order request.' }, 400)
        const decoder = new TextDecoder()
        let raw = ''
        let bytes = 0
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          bytes += value.byteLength
          if (bytes > 1024) {
            await reader.cancel()
            return response({ error: 'Invalid order request.' }, 413)
          }
          raw += decoder.decode(value, { stream: true })
        }
        body = JSON.parse(raw + decoder.decode())
      } catch {
        return response({ error: 'Invalid order request.' }, 400)
      }
      return response(await operations.transition(handle, body?.reference, body?.action))
    } catch (error) {
      return error instanceof OrderOperationError
        ? response({ error: error.message }, error.status)
        : response({ error: 'Order operations are temporarily unavailable.' }, 503)
    }
  }
  return { GET: dispatch, POST: dispatch }
}

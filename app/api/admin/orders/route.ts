import { adminOrderHandlers } from '../../../../server/db/admin-order-http'

// A live, authoritative provider source is required before binding the operations.
// Neither demo state nor a development flag can provide owner evidence.
const handlers = adminOrderHandlers(null)
export const GET = handlers.GET
export const POST = handlers.POST

import { createHash, randomBytes } from 'node:crypto'
import { normalizePhone } from '../../lib/model.ts'
import { districtMap, type GuestReceipt } from '../../lib/guest-order.ts'
import { withDatabase } from './environment.ts'

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const hash = (text: string) => createHash('sha256').update(text).digest('hex')
const validKey = (key: unknown): key is string => typeof key === 'string' && /^[a-f0-9]{64}$/.test(key)
export class CheckoutError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CheckoutError('Review your checkout details.', 400)
  return value as Record<string, unknown>
}
function field(value: unknown, max: number, optional = false) {
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u001f\u007f]/.test(value)
    || (!optional && !value.trim())) throw new CheckoutError('Review your delivery details.', 400)
  return value.trim()
}
export async function createGuestOrder(input: unknown) {
  const data = object(input)
  const { key, delivery } = data
  if (!validKey(key) || (delivery !== 'Standard' && delivery !== 'Express')) throw new CheckoutError('Review your checkout details.', 400)
  const contact = object(data.customer)
  const customer = {
    name: field(contact.name, 100),
    phone: normalizePhone(field(contact.phone, 28)),
    email: field(contact.email ?? '', 254, true),
    division: field(contact.division, 80),
    district: field(contact.district, 80),
    area: field(contact.area, 120),
    address: field(contact.address, 240),
  }
  if (!Object.hasOwn(districtMap, customer.division) || !districtMap[customer.division].includes(customer.district))
    throw new CheckoutError('Choose a valid division and district.', 400)
  if (!/^01[3-9]\d{8}$/.test(customer.phone) || (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)))
    throw new CheckoutError('Enter valid contact information.', 400)
  if (!Array.isArray(data.lines) || !data.lines.length || data.lines.length > 20) throw new CheckoutError('Review your bag.', 400)
  const lines = data.lines.map(value => {
    const { productId, variantId, quantity } = object(value)
    if (typeof productId !== 'string' || productId.length > 120 || !slug.test(productId)
      || typeof variantId !== 'string' || !uuid.test(variantId) || typeof quantity !== 'number'
      || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new CheckoutError('Review your bag.', 400)
    return { product_slug: productId, variant_id: variantId.toLowerCase(), quantity }
  }).sort((a, b) => a.variant_id.localeCompare(b.variant_id))
  if (new Set(lines.map(line => line.variant_id)).size !== lines.length) throw new CheckoutError('Review your bag.', 400)

  try {
    const reference = 'BG-' + randomBytes(12).toString('hex').toUpperCase()
    return await withDatabase('checkout', async client => {
      const result = await client.query<{ reference: string }>(
        'SELECT bengalina_checkout.place_order($1,$2,$3,$4,$5,$6) AS reference',
        [reference, hash(key), hash(JSON.stringify({ customer, delivery, lines })), customer, delivery, JSON.stringify(lines)],
      )
      return { reference: result.rows[0].reference }
    })
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : null
    if (code === 'P2001' || code === 'P2002') throw new CheckoutError('Some items are no longer available. Review your bag.', 409)
    if (code === 'P2003') throw new CheckoutError('This checkout key belongs to a different submission.', 409)
    throw new CheckoutError('Checkout is temporarily unavailable. Try again with the same bag.', 503)
  }
}

export async function findGuestOrder(input: unknown): Promise<GuestReceipt | null> {
  const { reference, key } = object(input)
  if (typeof reference !== 'string' || !/^BG-[0-9A-F]{24}$/.test(reference) || !validKey(key)) return null
  try {
    return await withDatabase('checkout', async client => {
      const result = await client.query<{ receipt: GuestReceipt | null }>(
        'SELECT bengalina_checkout.receipt($1,$2) AS receipt', [reference, hash(key)],
      )
      return result.rows[0]?.receipt ?? null
    })
  } catch {
    throw new CheckoutError('Order lookup is temporarily unavailable.', 503)
  }
}

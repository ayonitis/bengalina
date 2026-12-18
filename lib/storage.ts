import type { State } from './model'
type Validator = (value: unknown) => boolean
const string: Validator = (value) => typeof value === 'string'
const number: Validator = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const integer: Validator = (value) => number(value) && Number.isInteger(value)
const boolean: Validator = (value) => typeof value === 'boolean'
const list =
  (validate: Validator): Validator =>
  (value) =>
    Array.isArray(value) && value.every(validate)
const oneOf =
  (...options: string[]): Validator =>
  (value) =>
    typeof value === 'string' && options.includes(value)
const fields =
  (shape: Record<string, Validator>): Validator =>
  (value) => {
    if (!value || typeof value !== 'object') return false
    const record = value as Record<string, unknown>
    return Object.entries(shape).every(([key, validate]) =>
      validate(record[key]),
    )
  }
const status = oneOf(
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
)
const line = { productId: string, variantId: string, quantity: integer }
const state = fields({
  products: list(
    fields({
      id: string,
      name: string,
      department: oneOf('Men', 'Women', 'Accessories'),
      category: string,
      description: string,
      material: string,
      fit: string,
      care: string,
      price: number,
      cost: number,
      salePrice: (value) => value === null || number(value),
      image: string,
      images: list(string),
      variants: list(
        fields({
          id: string,
          sku: string,
          color: string,
          colorHex: string,
          size: string,
          stock: integer,
        }),
      ),
      newArrival: boolean,
      bestSeller: boolean,
      published: boolean,
    }),
  ),
  categories: fields({
    Men: list(string),
    Women: list(string),
    Accessories: list(string),
  }),
  cart: list(fields(line)),
  wishlist: list(string),
  orders: list(
    fields({
      id: string,
      customer: fields({
        name: string,
        phone: string,
        email: string,
        division: string,
        district: string,
        area: string,
        address: string,
      }),
      method: oneOf('Mobile payment', 'Card', 'Cash on delivery'),
      delivery: oneOf('Standard', 'Express'),
      status,
      payment: oneOf('Paid', 'Awaiting payment'),
      date: string,
      items: list(
        fields({
          ...line,
          name: string,
          image: string,
          color: string,
          size: string,
          price: number,
          cost: number,
        }),
      ),
      subtotal: number,
      discount: number,
      fee: number,
      total: number,
      coupon: string,
      history: list(fields({ status, date: string })),
    }),
  ),
  coupons: list(
    fields({
      code: string,
      kind: oneOf('percent', 'fixed', 'shipping'),
      value: number,
      minimum: number,
      expiresAt: string,
      usageLimit: integer,
      firstOrderOnly: boolean,
      active: boolean,
    }),
  ),
  banners: list(
    fields({
      id: string,
      title: string,
      copy: string,
      image: string,
      cta: string,
      href: string,
      active: boolean,
      starts: string,
      ends: string,
    }),
  ),
  popup: fields({
    active: boolean,
    delay: number,
    title: string,
    copy: string,
    code: string,
  }),
  announcement: string,
})
export function isSavedState(value: unknown): value is State {
  return state(value)
}

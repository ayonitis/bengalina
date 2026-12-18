export type Department = 'Men' | 'Women' | 'Accessories'
export type Variant = {
  id: string
  sku: string
  color: string
  colorHex: string
  size: string
  stock: number
  price?: number
  salePrice?: number | null
}
export type Product = {
  catalogueId?: string
  collections?: { slug: string; name: string }[]
  id: string
  name: string
  department: Department
  category: string
  description: string
  material: string
  fit: string
  care: string
  price: number
  cost: number
  salePrice: number | null
  image: string
  images: string[]
  variants: Variant[]
  newArrival: boolean
  bestSeller: boolean
  published: boolean
}
export type CartLine = {
  productId: string
  variantId: string
  quantity: number
}
export type Customer = {
  name: string
  phone: string
  email: string
  division: string
  district: string
  area: string
  address: string
}
export type Method = 'Mobile payment' | 'Card' | 'Cash on delivery'
export type Delivery = 'Standard' | 'Express'
export const lowStockThreshold = 3
export const statuses = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
] as const
export type Status = (typeof statuses)[number]
export type OrderItem = CartLine & {
  name: string
  image: string
  color: string
  size: string
  price: number
  cost: number
}
export type Order = {
  id: string
  customer: Customer
  method: Method
  delivery: Delivery
  status: Status
  payment: 'Paid' | 'Awaiting payment'
  date: string
  items: OrderItem[]
  subtotal: number
  discount: number
  fee: number
  total: number
  coupon: string
  history: { status: Status; date: string }[]
}
export type Coupon = {
  code: string
  kind: 'percent' | 'fixed' | 'shipping'
  value: number
  minimum: number
  expiresAt: string
  usageLimit: number
  firstOrderOnly: boolean
  active: boolean
}
export type Banner = {
  id: string
  title: string
  copy: string
  image: string
  cta: string
  href: string
  active: boolean
  starts: string
  ends: string
}
export type Popup = {
  active: boolean
  delay: number
  title: string
  copy: string
  code: string
}
export type State = {
  products: Product[]
  categories: Record<Department, string[]>
  cart: CartLine[]
  wishlist: string[]
  orders: Order[]
  coupons: Coupon[]
  banners: Banner[]
  popup: Popup
  announcement: string
}
export const money = (value: number) =>
  '৳' +
  new Intl.NumberFormat('en-BD', { maximumFractionDigits: 2 }).format(value)
export const price = (product: Product) => product.salePrice ?? product.price
export const normalizePhone = (phone: string) =>
  phone.replace(/\D/g, '').replace(/^880/, '0')
export function deliveryFee(
  subtotal: number,
  delivery: Delivery,
  district?: string,
) {
  return delivery === 'Express'
    ? 150
    : subtotal >= 3000
      ? 0
      : district && district.toLowerCase() !== 'dhaka'
        ? 120
        : 80
}
export function couponQuote(
  state: State,
  code: string,
  subtotal: number,
  fee: number,
  phone?: string,
) {
  const result = { discount: 0, shippingDiscount: 0, error: '' }
  if (!code.trim()) return result
  const coupon = state.coupons.find(
    (item) => item.code === code.trim().toUpperCase(),
  )
  const uses = state.orders.filter(
    (order) => order.coupon === coupon?.code && order.status !== 'Cancelled',
  )
  const expiration = coupon?.expiresAt
    ? Date.parse(coupon.expiresAt + 'T23:59:59+06:00')
    : Infinity
  if (!coupon?.active || !(Date.now() <= expiration))
    result.error = 'This coupon is invalid or expired.'
  else if (subtotal < coupon.minimum)
    result.error =
      'This coupon requires a subtotal of ' + money(coupon.minimum) + '.'
  else if (coupon.usageLimit && uses.length >= coupon.usageLimit)
    result.error = 'This coupon has reached its usage limit.'
  else if (
    coupon.firstOrderOnly &&
    phone &&
    state.orders.some(
      (order) =>
        order.status !== 'Cancelled' &&
        normalizePhone(order.customer.phone) === normalizePhone(phone),
    )
  )
    result.error = 'This coupon is for first orders only.'
  else if (coupon.kind === 'shipping') result.shippingDiscount = fee
  else
    result.discount = Math.min(
      subtotal,
      coupon.kind === 'percent'
        ? Math.round((subtotal * coupon.value) / 100)
        : coupon.value,
    )
  return result
}
export function canMove(from: Status, to: Status) {
  return (
    from !== to &&
    from !== 'Cancelled' &&
    from !== 'Delivered' &&
    (to === 'Cancelled' || statuses.indexOf(to) === statuses.indexOf(from) + 1)
  )
}
export function cartItems(state: State): OrderItem[] {
  return state.cart.flatMap((line) => {
    const product = state.products.find(
      (item) => item.id === line.productId && item.published,
    )
    const variant = product?.variants.find((item) => item.id === line.variantId)
    if (!product || !variant) return []
    return [
      {
        ...line,
        name: product.name,
        image: product.image,
        color: variant.color,
        size: variant.size,
        price: variant.salePrice ?? variant.price ?? price(product),
        cost: product.cost,
      },
    ]
  })
}
export function isBannerLive(banner: Banner) {
  const today = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Dhaka',
  })
  return (
    banner.active &&
    (!banner.starts || banner.starts <= today) &&
    (!banner.ends || banner.ends >= today)
  )
}

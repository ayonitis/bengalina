import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canMove,
  cartItems,
  couponQuote,
  deliveryFee,
  normalizePhone,
  price,
} from '../lib/model.ts'
import { seed } from '../lib/seed.ts'
import { isSavedState } from '../lib/storage.ts'

test('the complete seed round-trips and malformed nested data falls back', () => {
  assert.equal(seed.products.length, 30)
  assert.equal(isSavedState(JSON.parse(JSON.stringify(seed))), true)
  assert.equal(
    isSavedState({
      ...seed,
      products: [{ id: 'broken', variants: [], images: [] }],
    }),
    false,
  )
  assert.equal(isSavedState({ ...seed, popup: {} }), false)
})
test('demo delivery respects district, express and free standard delivery', () => {
  assert.equal(deliveryFee(500, 'Standard', 'Dhaka'), 80)
  assert.equal(deliveryFee(500, 'Standard', 'Sylhet'), 120)
  assert.equal(deliveryFee(3000, 'Standard'), 0)
  assert.equal(deliveryFee(3000, 'Express'), 150)
})
test('coupons enforce thresholds, expiry, first-order contact and usage limits', () => {
  assert.equal(couponQuote(seed, ' welcome10 ', 590, 80).discount, 59)
  assert.equal(couponQuote(seed, 'FREESHIP', 1000, 120).shippingDiscount, 120)
  assert.ok(couponQuote(seed, 'BENGALINA15', 1400, 80).error)
  assert.ok(couponQuote(seed, 'WELCOME10', 590, 80, '+8801000000000').error)
  const coupon = seed.coupons[0]
  assert.ok(
    couponQuote(
      { ...seed, coupons: [{ ...coupon, expiresAt: '2000-01-01' }] },
      coupon.code,
      590,
      80,
    ).error,
  )
  assert.ok(
    couponQuote(
      { ...seed, coupons: [{ ...coupon, expiresAt: 'bad-date' }] },
      coupon.code,
      590,
      80,
    ).error,
  )
  assert.ok(
    couponQuote(
      {
        ...seed,
        coupons: [{ ...coupon, usageLimit: 1 }],
        orders: [{ ...seed.orders[0], coupon: coupon.code }],
      },
      coupon.code,
      590,
      80,
    ).error,
  )
})
test('cart lines resolve the selected SKU at the current catalogue price', () => {
  const p = seed.products.find((product) => product.salePrice !== null)!
  const [variant] = p.variants
  const cart = [{ productId: p.id, variantId: variant.id, quantity: 2 }]
  const [item] = cartItems({ ...seed, cart })
  assert.equal(item.price, price(p))
  assert.equal(item.color, variant.color)
  assert.equal(item.quantity, 2)
  assert.deepEqual(cartItems({ ...seed, products: [], cart }), [])
})
test('order transitions and normalized local phone numbers', () => {
  assert.equal(normalizePhone('+880 1712-345678'), '01712345678')
  assert.equal(canMove('Pending', 'Confirmed'), true)
  assert.equal(canMove('Confirmed', 'Shipped'), false)
  assert.equal(canMove('Shipped', 'Cancelled'), true)
  assert.equal(canMove('Delivered', 'Cancelled'), false)
  assert.equal(canMove('Cancelled', 'Pending'), false)
})

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { createGuestOrder, findGuestOrder } from './guest-orders.ts'
import { databaseSettings } from './environment.ts'

if (process.env.BENGALINA_DB_ENV !== 'test' || process.env.BENGALINA_DB_PORT !== '55644') {
  throw new Error('Use the dedicated checkout fixture cluster on loopback port 55644')
}
const settings = databaseSettings('checkout')
const database = { host: '127.0.0.1', port: settings.port, database: settings.database, ssl: false, password: 'fixture-only' }
const admin = new pg.Client({ ...database, user: 'phase1_cluster' })
const checkout = new pg.Client({ ...database, user: 'bengalina_checkout' })
const customer = { name: 'Fixture Guest', phone: '01700000000', email: 'fixture@example.invalid', division: 'Dhaka', district: 'Dhaka', area: 'Fixture Area', address: 'Synthetic delivery address' }
let variant: { id: string; slug: string; price: string }
let second: typeof variant
let reference: string
const token = (index: number) => index.toString(16).padStart(64, '0')
const order = (key: string, selected = variant, quantity = 1) => ({
  key, customer, delivery: 'Standard', subtotal: 1, total: 1,
  lines: [{ productId: selected.slug, variantId: selected.id, quantity, price: 1, name: 'Forged client name' }],
})
const stock = async (id: string) => (await admin.query('SELECT on_hand FROM bengalina.inventory_balances WHERE variant_id=$1', [id])).rows[0].on_hand as number

before(async () => {
  await admin.connect()
  await checkout.connect()
  const count = await admin.query('SELECT count(*)::integer AS count FROM bengalina_checkout.orders')
  assert.equal(count.rows[0].count, 0, 'Use an empty disposable checkout fixture database')
  const { rows } = await admin.query(`
    SELECT v.id, p.slug, coalesce(v.sale_price_minor,v.price_minor) AS price
    FROM bengalina.product_variants v JOIN bengalina.products p ON p.id=v.product_id
    JOIN bengalina.inventory_balances b ON b.variant_id=v.id
    WHERE p.published AND v.active AND b.on_hand >= 3
    ORDER BY v.sku LIMIT 2`)
  ;[variant, second] = rows
  assert.ok(variant && second)
})
after(async () => { await Promise.all([admin.end(), checkout.end()]) })

test('creates a COD order and snapshots authoritative price and stock', async () => {
  const before = await stock(variant.id)
  ;({ reference } = await createGuestOrder(order(token(1))))
  assert.match(reference, /^BG-[A-F0-9]{24}$/)
  const receipt = await findGuestOrder({ reference, key: token(1) })
  assert.ok(receipt)
  const price = Number(variant.price) / 100
  assert.equal(receipt.subtotal, price)
  assert.equal(receipt.fee, price >= 3000 ? 0 : 80)
  assert.equal(receipt.total, receipt.subtotal + receipt.fee)
  assert.equal(receipt.items[0].price, price)
  assert.notEqual(receipt.items[0].name, 'Forged client name')
  assert.equal(receipt.status, 'Pending')
  assert.equal(await stock(variant.id), before - 1)
})

test('invalid product and mismatched or malformed variant deny without reserving', async () => {
  const before = await stock(variant.id)
  await assert.rejects(createGuestOrder(order(token(2), { ...variant, slug: 'missing-product' })), { status: 409 })
  await assert.rejects(createGuestOrder(order(token(2), { ...variant, id: '00000000-0000-4000-8000-000000000001' })), { status: 409 })
  await assert.rejects(createGuestOrder(order(token(2), { ...variant, id: 'invalid' })), { status: 400 })
  await assert.rejects(createGuestOrder({ ...order(token(2)), customer: { ...customer, district: 'invalid' } }), { status: 400 })
  assert.equal(await stock(variant.id), before)
})

test('concurrent orders cannot oversell and insufficient stock is rejected', async () => {
  const before = await stock(second.id)
  await admin.query(`INSERT INTO bengalina.inventory_movements(operation_key,variant_id,delta,actor,reason)
    VALUES ('checkout-test:limit',$1,$2,'fixture','concurrency fixture')`, [second.id, 1 - before])
  const results = await Promise.allSettled([createGuestOrder(order(token(3), second)), createGuestOrder(order(token(4), second))])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  const rejected = results.find(result => result.status === 'rejected')
  assert.equal(rejected?.reason.status, 409)
  assert.equal(await stock(second.id), 0)
  await assert.rejects(createGuestOrder(order(token(5), second)), { status: 409 })
})

test('concurrent duplicate submissions return one order and one reservation', async () => {
  const before = await stock(variant.id)
  const [first, second] = await Promise.all([createGuestOrder(order(token(6))), createGuestOrder(order(token(6)))])
  assert.deepEqual(first, second)
  assert.equal(await stock(variant.id), before - 1)
  const { rows } = await admin.query('SELECT count(*)::integer AS count FROM bengalina_checkout.items WHERE reference=$1', [first.reference])
  assert.equal(rows[0].count, 1)
  await assert.rejects(createGuestOrder(order(token(6), variant, 2)), { status: 409 })
})

test('expiry releases stock exactly once and keeps the receipt accessible', async () => {
  const before = await stock(variant.id)
  await admin.query(`UPDATE bengalina_checkout.orders SET created_at=clock_timestamp()-interval '31 minutes',
    expires_at=clock_timestamp()-interval '1 minute' WHERE reference=$1`, [reference])
  await admin.query('SELECT bengalina_checkout.expire_orders()')
  await admin.query('SELECT bengalina_checkout.expire_orders()')
  assert.equal(await stock(variant.id), before + 1)
  assert.equal((await findGuestOrder({ reference, key: token(1) }))?.status, 'Expired')
})

test('receipt requires both exact reference and key and omits private fields', async () => {
  assert.equal(await findGuestOrder({ reference, key: token(999) }), null)
  assert.equal(await findGuestOrder({ reference: 'BG-' + '0'.repeat(24), key: token(1) }), null)
  const receipt = await findGuestOrder({ reference, key: token(1) })
  assert.ok(receipt)
  assert.deepEqual(Object.keys(receipt).sort(), ['createdAt','delivery','expiresAt','fee','items','reference','status','subtotal','total','updatedAt'].sort())
  const text = JSON.stringify(receipt)
  for (const secret of [customer.phone, customer.address, customer.email, token(1), variant.id]) {
    assert.equal(text.includes(secret), false)
  }
  await assert.rejects(checkout.query('SELECT customer FROM bengalina_checkout.orders'), { code: '42501' })
  await assert.rejects(checkout.query('UPDATE bengalina.inventory_balances SET on_hand=0'), { code: '42501' })
})

test('a database error after inserting the order rolls back the order, items and reserve', async () => {
  const before = await stock(variant.id)
  const initial = (await admin.query('SELECT count(*)::integer AS count FROM bengalina_checkout.orders')).rows[0].count
  await admin.query(`CREATE FUNCTION bengalina_checkout.fixture_fail_reservation() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF NEW.actor = 'guest-checkout' THEN RAISE EXCEPTION 'fixture internal detail'; END IF; RETURN NEW; END; $$;
    CREATE TRIGGER fixture_fail_reservation BEFORE INSERT ON bengalina.inventory_movements
      FOR EACH ROW EXECUTE FUNCTION bengalina_checkout.fixture_fail_reservation()`)
  try {
    await assert.rejects(createGuestOrder(order(token(7))), { status: 503, message: 'Checkout is temporarily unavailable. Try again with the same bag.' })
    assert.equal(await stock(variant.id), before)
    assert.equal((await admin.query('SELECT count(*)::integer AS count FROM bengalina_checkout.orders')).rows[0].count, initial)
  } finally {
    await admin.query('DROP TRIGGER fixture_fail_reservation ON bengalina.inventory_movements; DROP FUNCTION bengalina_checkout.fixture_fail_reservation()')
  }
})

test('misconfigured database results are sanitized', async () => {
  const previous = process.env.BENGALINA_CHECKOUT_DATABASE_URL
  process.env.BENGALINA_CHECKOUT_DATABASE_URL = 'synthetic-invalid-connection'
  try {
    await assert.rejects(createGuestOrder(order(token(8))), { status: 503 })
    await assert.rejects(findGuestOrder({ reference, key: token(1) }), { status: 503, message: 'Order lookup is temporarily unavailable.' })
  } finally {
    if (previous === undefined) delete process.env.BENGALINA_CHECKOUT_DATABASE_URL
    else process.env.BENGALINA_CHECKOUT_DATABASE_URL = previous
  }
})

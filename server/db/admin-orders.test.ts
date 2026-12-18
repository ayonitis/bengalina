import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { adminOrderHandlers } from './admin-order-http.ts'
import { createAdminOrders } from './admin-orders.ts'
import { createGuestOrder, findGuestOrder } from './guest-orders.ts'

if (process.env.BENGALINA_DB_ENV !== 'test' || process.env.BENGALINA_DB_PORT !== '55643') {
  throw new Error('Use the dedicated loopback order-operation fixture database')
}
const client = new pg.Client({
  host: '127.0.0.1', port: 55643, database: 'bengalina_p1_test', user: 'phase1_cluster', ssl: false,
})
const pin = { ownerId: '5d22d320-b297-4759-b7da-35b030f35bbb', issuer: 'https://fixture.invalid/auth/v1' }
const sessionId = '5c7c09a0-c02d-4c1c-82b0-1707cf1e057b'
const factorId = '3923eb18-3513-4ab9-95ec-c2d5c067d2da'
const handle = randomBytes(32).toString('base64url')
const digest = createHash('sha256').update(handle).digest('hex')
const observation = () => ({
  issuer: pin.issuer, subject: pin.ownerId, sessionId, active: true, aal: 2,
  factorId, factorVerified: true, observedAt: Date.now(), expiresAt: Date.now() + 30_000,
})
const ops = createAdminOrders({ pin, readerPassword: 'fixture-only', source: async () => observation() })
const handlers = adminOrderHandlers(ops)
const base = 'http://127.0.0.1:3129'
let variant: { id: string; slug: string }

function request(method: 'GET' | 'POST', body?: object, auth?: string, origin = base) {
  const headers: Record<string,string> = { host: '127.0.0.1:3129', origin, 'content-type': 'application/json' }
  if (auth) headers.cookie = '__Host-bengalina-owner=' + auth
  return new Request(base + '/api/admin/orders', { method, headers, body: body ? JSON.stringify(body) : undefined })
}
async function place() {
  const key = randomBytes(32).toString('hex')
  const { reference } = await createGuestOrder({
    key, delivery: 'Standard', customer: {
      name: 'Fixture Guest', phone: '01700000000', email: '', division: 'Dhaka',
      district: 'Dhaka', area: 'Fixture Area', address: 'Synthetic delivery address',
    }, lines: [{ productId: variant.slug, variantId: variant.id, quantity: 1 }],
  })
  return { reference, key }
}
async function stock() {
  const { rows } = await client.query('SELECT on_hand FROM bengalina.inventory_balances WHERE variant_id=$1', [variant.id])
  return rows[0].on_hand as number
}
async function audits(reference: string) {
  return (await client.query('SELECT previous_status,next_status,owner_id FROM bengalina_checkout.transition_audit WHERE reference=$1 ORDER BY occurred_at', [reference])).rows
}

before(async () => {
  await client.connect()
  const existing = await client.query('SELECT id FROM bengalina_auth.owner')
  assert.ok(existing.rowCount === 0 || (existing.rowCount === 1 && existing.rows[0].id === pin.ownerId))
  await client.query('INSERT INTO bengalina_auth.owner(id,issuer,enabled,epoch) VALUES ($1,$2,true,7) ON CONFLICT (id) DO NOTHING', [pin.ownerId, pin.issuer])
  const now = Date.now()
  await client.query(`INSERT INTO bengalina_auth.owner_session
    (handle_digest,owner_id,epoch,provider_session_id,factor_id,started_at,last_active_at,mfa_at,expires_at)
    VALUES ($1,$2,7,$3,$4,$5,$5,$5,$6)`, [digest,pin.ownerId,sessionId,factorId,now,now+600_000])
  const result = await client.query(`SELECT v.id,p.slug FROM bengalina.product_variants v
    JOIN bengalina.products p ON p.id=v.product_id JOIN bengalina.inventory_balances b ON b.variant_id=v.id
    WHERE p.published AND v.active ORDER BY b.on_hand DESC LIMIT 1`)
  variant = result.rows[0]
  assert.ok(variant)
})
after(async () => { await ops.close(); await client.end() })

test('anonymous, unauthorized, cross-origin and disabled runtime requests deny', async () => {
  assert.equal((await handlers.GET(request('GET'))).status, 403)
  assert.equal((await handlers.GET(request('GET', undefined, 'x'.repeat(43)))).status, 403)
  assert.equal((await handlers.POST(request('POST', {}, handle, 'https://other.invalid'))).status, 403)
  assert.equal((await adminOrderHandlers(null).GET(request('GET', undefined, handle))).status, 503)
})

test('missing, invalid and unavailable provider evidence never list or write', async () => {
  const { reference } = await place()
  for (const [source, status] of [
    [async () => null, 403],
    [async () => ({ ...observation(), aal: 1 }), 403],
    [async () => ({ ...observation(), factorId: 'wrong' }), 403],
    [async () => { throw new Error('internal fixture detail') }, 503],
  ] as const) {
    const scoped = createAdminOrders({ pin, source, readerPassword: 'fixture-only' })
    try {
      const result = await adminOrderHandlers(scoped).POST(request('POST', { reference, action: 'Confirmed' }, handle))
      assert.equal(result.status, status)
      assert.equal((await result.text()).includes('internal fixture detail'), false)
      await assert.rejects(scoped.list(handle), { status })
    } finally { await scoped.close() }
  }
  assert.deepEqual(await audits(reference), [])
})

test('owner lists minimal orders and advances COD to delivery with audit', async () => {
  const { reference, key } = await place()
  const listed = await handlers.GET(request('GET', undefined, handle))
  assert.equal(listed.status, 200)
  assert.equal(listed.headers.get('cache-control'), 'private, no-store')
  const row = (await listed.json()).orders.find((item: { reference: string }) => item.reference === reference)
  assert.deepEqual(Object.keys(row).sort(), ['createdAt','reference','status','total'])
  await assert.rejects(ops.transition(handle, reference, 'Delivered'), { status: 409 })
  for (const action of ['Confirmed','Processing','Shipped','Delivered']) {
    const result = await handlers.POST(request('POST', { reference, action, ownerId: 'forged' }, handle))
    assert.equal(result.status, 200)
    assert.equal((await result.json()).status, action)
  }
  const reserved = await stock()
  await assert.rejects(ops.transition(handle, reference, 'Cancelled'), { status: 409 })
  assert.equal(await stock(), reserved)
  assert.equal((await findGuestOrder({ reference, key }))?.status, 'Delivered')
  assert.deepEqual((await audits(reference)).map(row => [row.previous_status,row.next_status,row.owner_id]), [
    ['Pending','Confirmed',pin.ownerId], ['Confirmed','Processing',pin.ownerId],
    ['Processing','Shipped',pin.ownerId], ['Shipped','Delivered',pin.ownerId],
  ])
})

test('concurrent confirmation and cancellation each succeed only once', async () => {
  const { reference, key } = await place()
  const before = await stock()
  for (const action of ['Confirmed', 'Cancelled']) {
    const results = await Promise.allSettled([ops.transition(handle, reference, action), ops.transition(handle, reference, action)])
    assert.equal(results.filter(value => value.status === 'fulfilled').length, 1)
    assert.equal(results.find(value => value.status === 'rejected')?.reason.status, 409)
  }
  assert.equal(await stock(), before + 1)
  assert.equal((await findGuestOrder({ reference, key }))?.status, 'Cancelled')
  assert.equal((await audits(reference)).length, 2)
})

test('revocation and epoch drift during provider verification deny', async () => {
  const { reference } = await place()
  for (const change of ['revoked_at=started_at','epoch=8']) {
    const scoped = createAdminOrders({
      pin, readerPassword: 'fixture-only', source: async () => {
        await client.query('UPDATE bengalina_auth.owner_session SET ' + change + ' WHERE handle_digest=$1', [digest])
        return observation()
      },
    })
    try { await assert.rejects(scoped.transition(handle, reference, 'Confirmed'), { status: 403 }) }
    finally {
      await client.query('UPDATE bengalina_auth.owner_session SET revoked_at=NULL,epoch=7 WHERE handle_digest=$1', [digest])
      await scoped.close()
    }
  }
  assert.deepEqual(await audits(reference), [])
})

test('transaction rechecks revocation after the guard has returned', async () => {
  const { reference } = await place()
  await client.query('SELECT pg_advisory_lock(489723905)')
  const pending = ops.transition(handle, reference, 'Confirmed').then(() => 200, error => error.status)
  try {
    let waiting = false
    for (let count = 0; count < 100 && !waiting; count++) {
      const { rows } = await client.query(`SELECT EXISTS (
        SELECT FROM pg_stat_activity WHERE usename='bengalina_order_operator'
        AND wait_event='advisory' AND query LIKE '%admin_transition%') AS waiting`)
      waiting = rows[0].waiting
      if (!waiting) await delay(10)
    }
    assert.equal(waiting, true, 'Expected the write to be waiting after the guard')
    await client.query('UPDATE bengalina_auth.owner_session SET revoked_at=started_at WHERE handle_digest=$1', [digest])
  } finally {
    await client.query('SELECT pg_advisory_unlock(489723905)')
    assert.equal(await pending, 403)
    await client.query('UPDATE bengalina_auth.owner_session SET revoked_at=NULL WHERE handle_digest=$1', [digest])
  }
  assert.deepEqual(await audits(reference), [])
})

test('audit failure rolls back status and stock release together', async () => {
  const { reference, key } = await place()
  const before = await stock()
  await client.query(`CREATE FUNCTION bengalina_checkout.fixture_reject_audit() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'fixture audit failure'; END; $$;
    CREATE TRIGGER fixture_reject_audit BEFORE INSERT ON bengalina_checkout.transition_audit
    FOR EACH ROW EXECUTE FUNCTION bengalina_checkout.fixture_reject_audit()`)
  try {
    await assert.rejects(ops.transition(handle, reference, 'Cancelled'), { status: 503 })
    assert.equal(await stock(), before)
    assert.equal((await findGuestOrder({ reference, key }))?.status, 'Pending')
    assert.deepEqual(await audits(reference), [])
  } finally {
    await client.query('DROP TRIGGER fixture_reject_audit ON bengalina_checkout.transition_audit; DROP FUNCTION bengalina_checkout.fixture_reject_audit()')
  }
})

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import pg from 'pg'
import { databaseSettings, withDatabase } from './environment.ts'

if (process.env.BENGALINA_DB_ENV !== 'test') {
  throw new Error('Foundation integration tests require BENGALINA_DB_ENV=test.')
}

const hasCode = (code: string) => (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === code

function command(filename: string) {
  const path = fileURLToPath(new URL(filename, import.meta.url))
  const result = spawnSync(process.execPath, ['--experimental-strip-types', path], { stdio: 'pipe' })
  assert.equal(result.status, 0, 'Phase 1 subprocess failed without disclosing connection details')
}

test('configuration rejects non-loopback, wrong role, wrong database and production consumers', () => {
  const valid = {
    BENGALINA_DB_ENV: 'test',
    BENGALINA_RUNTIME_DATABASE_URL: 'postgresql://bengalina_runtime:fixture-only@127.0.0.1:55471/bengalina_p1_test',
  }
  assert.equal(databaseSettings('runtime', valid).database, 'bengalina_p1_test')
  assert.throws(() => databaseSettings('runtime', { ...valid, NODE_ENV: 'production' }))
  assert.throws(() => databaseSettings('runtime', { ...valid, BENGALINA_DB_ENV: 'local' }))
  for (const url of [
    valid.BENGALINA_RUNTIME_DATABASE_URL.replace('127.0.0.1', 'example.invalid'),
    valid.BENGALINA_RUNTIME_DATABASE_URL.replace('bengalina_runtime', 'bengalina_migrator'),
    valid.BENGALINA_RUNTIME_DATABASE_URL + '?sslmode=disable',
  ]) {
    assert.throws(() => databaseSettings('runtime', { ...valid, BENGALINA_RUNTIME_DATABASE_URL: url }))
  }
})

test('version runner and seed rerun preserve counts, IDs, ledger and manually changed data', async () => {
  command('migrate.ts')
  command('seed.ts')
  const initial = await withDatabase('backup', async (client) => {
    const { rows } = await client.query(`
      SELECT (SELECT count(*) FROM bengalina.categories) categories,
        (SELECT count(*) FROM bengalina.products) products,
        (SELECT count(*) FROM bengalina.collections) collections,
        (SELECT count(*) FROM bengalina.product_collections) memberships,
        (SELECT count(*) FROM bengalina.product_variants) variants,
        (SELECT count(*) FROM bengalina.product_media) media,
        (SELECT count(*) FROM bengalina.inventory_balances) balances,
        (SELECT count(*) FROM bengalina.inventory_movements) movements,
        (SELECT sum(on_hand) FROM bengalina.inventory_balances) units,
        (SELECT md5(string_agg(id::text, ',' ORDER BY id)) FROM bengalina.product_variants) variant_ids
    `)
    return rows[0]
  })
  assert.deepEqual({ ...initial, variant_ids: undefined }, {
    categories: '23', products: '30', collections: '2', memberships: '22',
    variants: '198', media: '60', balances: '198', movements: '175', units: '1643', variant_ids: undefined,
  })
  await withDatabase('migrate', async (client) => {
    await client.query('SET ROLE bengalina_owner')
    const before = await client.query("SELECT name FROM bengalina.products WHERE slug = 'the-everyday-tee'")
    try {
      await client.query("UPDATE bengalina.products SET name = 'Temporary fixture edit' WHERE slug = 'the-everyday-tee'")
      command('migrate.ts')
      command('seed.ts')
      const after = await client.query(`
        SELECT (SELECT count(*) FROM bengalina_migrations.__drizzle_migrations) migrations,
          (SELECT name FROM bengalina.products WHERE slug='the-everyday-tee') name,
          (SELECT count(*) FROM bengalina.inventory_movements) movements,
          (SELECT sum(on_hand) FROM bengalina.inventory_balances) units,
          (SELECT md5(string_agg(id::text, ',' ORDER BY id)) FROM bengalina.product_variants) variant_ids
      `)
      assert.deepEqual(after.rows[0], {
        migrations: '1', name: 'Temporary fixture edit', movements: initial.movements,
        units: initial.units, variant_ids: initial.variant_ids,
      })
    } finally {
      await client.query("UPDATE bengalina.products SET name = $1 WHERE slug = 'the-everyday-tee'", [before.rows[0].name])
    }
  })
})

test('relational, price, stock and ledger constraints roll back invalid operations', async () => {
  await withDatabase('migrate', async (client) => {
    await client.query('SET ROLE bengalina_owner')
    await client.query('BEGIN')
    async function expectFailure(query: string, code: string) {
      await client.query('SAVEPOINT phase1_negative')
      await assert.rejects(client.query(query), hasCode(code))
      await client.query('ROLLBACK TO SAVEPOINT phase1_negative')
      await client.query('RELEASE SAVEPOINT phase1_negative')
    }
    try {
      await expectFailure("INSERT INTO bengalina.categories (department, slug, name) VALUES ('Men','t-shirts','Duplicate')", '23505')
      await expectFailure("UPDATE bengalina.products SET category_id = gen_random_uuid() WHERE slug = 'the-everyday-tee'", '23503')
      await expectFailure("UPDATE bengalina.product_variants SET price_minor = -1 WHERE sku = 'BG-1-SS'", '23514')
      await expectFailure("UPDATE bengalina.product_variants SET sale_price_minor = price_minor WHERE sku = 'BG-1-SS'", '23514')
      await expectFailure("UPDATE bengalina.product_variants SET sku = 'bg-1-ss' WHERE sku = 'BG-1-SS'", '23514')
      await expectFailure("UPDATE bengalina.product_media SET width_px = 40, height_px = NULL WHERE object_key = 'images/product-1.webp'", '23514')
      await expectFailure("UPDATE bengalina.product_media SET variant_id = (SELECT id FROM bengalina.product_variants WHERE sku = 'BG-2-SS') WHERE object_key = 'images/product-1.webp'", '23503')
      const movement = (key: string, delta: number) =>
        "INSERT INTO bengalina.inventory_movements (operation_key, variant_id, delta, actor, reason) SELECT '" +
        key + "', id, " + delta + ", 'integration-test', 'constraint exercise' FROM bengalina.product_variants WHERE sku = 'BG-1-SS'"
      await expectFailure(movement('invalid-zero', 0), '23514')
      await expectFailure(movement('insufficient', -1000), '23514')
      await expectFailure('UPDATE bengalina.inventory_movements SET delta = 1', '23514')
      await expectFailure('TRUNCATE bengalina.inventory_movements', '23514')
      await client.query(movement('repeat-operation', 2))
      await client.query(movement('repeat-operation', 2) + ' ON CONFLICT (operation_key) DO NOTHING')
      const { rows } = await client.query(`
        SELECT b.on_hand, b.version, count(m.*)::int AS movements, sum(m.delta)::int AS total
        FROM bengalina.inventory_balances b
        JOIN bengalina.product_variants v ON v.id = b.variant_id
        JOIN bengalina.inventory_movements m ON m.variant_id = v.id
        WHERE v.sku = 'BG-1-SS' GROUP BY b.on_hand, b.version
      `)
      assert.deepEqual(rows[0], { on_hand: 4, version: 2, movements: 2, total: 4 })
    } finally {
      await client.query('ROLLBACK')
    }
  })
})

test('owner is NOLOGIN, runtime is read-only, backup is read-only, anonymous is denied', async () => {
  await withDatabase('runtime', async (client) => {
    const { rows } = await client.query("SELECT sku, price_minor FROM bengalina.product_variants WHERE sku = 'BG-1-SS'")
    assert.deepEqual(rows, [{ sku: 'BG-1-SS', price_minor: '59000' }])
    const ownership = await client.query("SELECT rolcanlogin FROM pg_roles WHERE rolname IN ('bengalina_owner', 'bengalina_restore_owner')")
    assert.deepEqual(ownership.rows, [{ rolcanlogin: false }, { rolcanlogin: false }])
    for (const sql of [
      'SELECT cost_minor FROM bengalina.product_variants',
      'SELECT * FROM bengalina.inventory_movements',
      'SELECT * FROM bengalina_migrations.__drizzle_migrations',
      'CREATE TABLE bengalina.p1_forbidden (id int)',
      'ALTER TABLE bengalina.products ADD COLUMN p1_forbidden int',
      'UPDATE bengalina.inventory_balances SET on_hand = 0',
      'SET ROLE bengalina_owner',
    ]) {
      await assert.rejects(client.query(sql), hasCode('42501'))
    }
    const grant = await client.query('GRANT SELECT ON bengalina.products TO bengalina_anon')
    assert.equal(grant.command, 'GRANT') // PostgreSQL may warn rather than fail when no grant option exists.
    const privilege = await client.query("SELECT has_table_privilege('bengalina_anon', 'bengalina.products', 'SELECT') AS allowed")
    assert.equal(privilege.rows[0].allowed, false)
  })
  await withDatabase('backup', async (client) => {
    assert.equal((await client.query('SELECT count(*) FROM bengalina.product_variants WHERE cost_minor >= 0')).rows[0].count, '198')
    await assert.rejects(client.query('UPDATE bengalina.inventory_balances SET on_hand = 0'), hasCode('42501'))
  })
  const settings = databaseSettings('anon')
  const anonymous = new pg.Client({ host: '127.0.0.1', database: settings.database, port: settings.port, user: settings.role, password: settings.password })
  try {
    await anonymous.connect()
    await assert.rejects(anonymous.query('SELECT name FROM bengalina.products'), hasCode('42501'))
    await assert.rejects(anonymous.query("UPDATE bengalina.products SET name = 'forbidden'"), hasCode('42501'))
  } finally {
    await anonymous.end()
  }
})

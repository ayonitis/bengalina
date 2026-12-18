import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { after, before, beforeEach, test } from 'node:test'
import pg from 'pg'
import { connectPostgresOwnerSessions } from './postgres-owner-session.ts'

const port = Number(process.env.BENGALINA_P2_TEST_PORT)
const logPath = process.env.BENGALINA_P2_TEST_LOG
if (!Number.isInteger(port) || port < 1024 || port > 65535 || !logPath) {
  throw new Error('Provide the isolated local cluster port and statement log path')
}
const config = { host: '127.0.0.1', port, database: 'bengalina_p2_test', password: 'fixture-only', ssl: false }
const admin = new pg.Client({ ...config, user: 'phase1_cluster' })
const reader = new pg.Client({ ...config, user: 'bengalina_auth_reader' })
const anonymous = new pg.Client({ ...config, user: 'bengalina_anon' })
const ownerId = '11111111-1111-4111-8111-111111111111'
const providerSessionId = '22222222-2222-4222-8222-222222222222'
const factorId = '33333333-3333-4333-8333-333333333333'
const otherId = '44444444-4444-4444-8444-444444444444'
const issuer = 'https://fixture.invalid/auth/v1'
const pin = { id: ownerId, issuer }
const handle = 'OfflineFixtureHandleNeverInDatabaseLogAAAAA'
const digest = createHash('sha256').update(handle).digest('hex')
const now = 600_000_000
const minute = 60_000
const repo = connectPostgresOwnerSessions({ port, password: config.password, pin, now: () => now })
const schema = await readFile(new URL('./postgres.sql', import.meta.url), 'utf8')
const evidence = { ownerId, issuer, providerSessionId, factorId, aal: 2, active: true }
const denied = { allowed: false, reason: 'invalid' }

before(async () => {
  assert.equal(handle.length, 43)
  await admin.connect()
  await admin.query(schema)
  const existing = await admin.query(
    'SELECT EXISTS (SELECT FROM bengalina_auth.owner WHERE id <> $1) OR EXISTS (SELECT FROM bengalina_auth.owner_session WHERE handle_digest <> $2) AS unexpected',
    [ownerId, digest],
  )
  assert.equal(existing.rows[0]?.unexpected, false, 'Use a disposable Phase 2 fixture database')
  await admin.query('CREATE SCHEMA IF NOT EXISTS unrelated; CREATE TABLE IF NOT EXISTS unrelated.catalogue (secret text)')
  await admin.query('GRANT CONNECT ON DATABASE bengalina_p2_test TO bengalina_anon')
  await reader.connect()
  await anonymous.connect()
})
after(async () => { await Promise.all([repo.close(), admin.end(), reader.end(), anonymous.end()]) })

beforeEach(async () => {
  await admin.query('DELETE FROM bengalina_auth.owner_session WHERE handle_digest = $1', [digest])
  await admin.query('DELETE FROM bengalina_auth.owner WHERE id = $1', [ownerId])
  await admin.query('INSERT INTO bengalina_auth.owner (id, issuer, enabled, epoch) VALUES ($1, $2, true, 7)', [ownerId, issuer])
  await admin.query(`INSERT INTO bengalina_auth.owner_session
    (handle_digest, owner_id, epoch, provider_session_id, factor_id, started_at, last_active_at, mfa_at, expires_at)
    VALUES ($1,$2,7,$3,$4,$5,$5,$5,$6)`, [digest, ownerId, providerSessionId, factorId, now - minute, now + minute])
})

test('schema reruns without altering fixtures, and lookup returns only current digest-bound evidence', async () => {
  await admin.query(schema)
  const result = await repo.load(digest)
  assert.equal(result?.owner.id, ownerId)
  assert.equal(result?.session.idleExpiresAt, now + 29 * minute)
  assert.equal(result?.session.absoluteExpiresAt, now + 479 * minute)
  assert.equal((await repo.guard(async () => evidence)(handle)).allowed, true)
  assert.equal(await repo.load('0'.repeat(64)), null)
  assert.equal(await repo.load(handle), null)
})

test('constraints enforce singleton, ownership, digest and temporal invariants', async () => {
  await assert.rejects(admin.query('INSERT INTO bengalina_auth.owner (id, issuer) VALUES ($1,$2)', [otherId, issuer]), { code: '23505' })
  await assert.rejects(admin.query('UPDATE bengalina_auth.owner_session SET owner_id = $1', [otherId]), { code: '23503' })
  await assert.rejects(admin.query("UPDATE bengalina_auth.owner_session SET handle_digest = 'invalid'"), { code: '23514' })
  await assert.rejects(admin.query('UPDATE bengalina_auth.owner_session SET expires_at = started_at'), { code: '23514' })
})

test('missing, disabled or wrong pinned owner and wrong issuer are denied', async () => {
  await admin.query('UPDATE bengalina_auth.owner SET enabled = false')
  assert.equal(await repo.load(digest), null)
  await admin.query("UPDATE bengalina_auth.owner SET enabled = true, issuer = 'https://other.invalid/auth/v1'")
  assert.equal(await repo.load(digest), null)
  await admin.query('UPDATE bengalina_auth.owner SET issuer = $1', [issuer])
  const wrongOwner = connectPostgresOwnerSessions({ port, password: config.password, pin: { ...pin, id: otherId }, now: () => now })
  try { assert.equal(await wrongOwner.load(digest), null) } finally { await wrongOwner.close() }
  await admin.query('DELETE FROM bengalina_auth.owner_session WHERE handle_digest = $1', [digest])
  await admin.query('DELETE FROM bengalina_auth.owner WHERE id = $1', [ownerId])
  assert.equal(await repo.load(digest), null)
})

test('revoked sessions, owner/session epoch drift and all deadlines deny', async () => {
  await admin.query('UPDATE bengalina_auth.owner_session SET revoked_at = $1', [now])
  assert.equal(await repo.load(digest), null)
  await admin.query('UPDATE bengalina_auth.owner_session SET revoked_at = null, epoch = 6')
  assert.equal(await repo.load(digest), null)
  await admin.query('UPDATE bengalina_auth.owner_session SET epoch = 7; UPDATE bengalina_auth.owner SET epoch = 8')
  assert.equal(await repo.load(digest), null)
  await admin.query('UPDATE bengalina_auth.owner SET epoch = 7')
  await admin.query('UPDATE bengalina_auth.owner_session SET expires_at = $1', [now])
  assert.equal(await repo.load(digest), null)
  await admin.query('UPDATE bengalina_auth.owner_session SET started_at=$1,last_active_at=$2,mfa_at=$2,expires_at=$3', [now-31*minute,now-30*minute,now+minute])
  assert.equal(await repo.load(digest), null)
  await admin.query('UPDATE bengalina_auth.owner_session SET started_at=$1,last_active_at=$2,mfa_at=$2,expires_at=$3', [now-480*minute,now-minute,now])
  assert.equal(await repo.load(digest), null)
})

test('revocation and epoch changes during provider verification win', async () => {
  assert.deepEqual(await repo.guard(async () => {
    await admin.query('UPDATE bengalina_auth.owner_session SET revoked_at = $1', [now])
    return evidence
  })(handle), denied)
  await admin.query('UPDATE bengalina_auth.owner_session SET revoked_at = null')
  assert.deepEqual(await repo.guard(async () => {
    await admin.query('UPDATE bengalina_auth.owner SET epoch = epoch + 1')
    return evidence
  })(handle), denied)
})

test('reader cannot write, create objects, assume another role or read unrelated data', async () => {
  assert.equal((await reader.query('SELECT id FROM bengalina_auth.owner')).rowCount, 1)
  for (const sql of [
    'SELECT singleton FROM bengalina_auth.owner',
    'INSERT INTO bengalina_auth.owner DEFAULT VALUES',
    'UPDATE bengalina_auth.owner SET enabled = false',
    'DELETE FROM bengalina_auth.owner_session',
    'TRUNCATE bengalina_auth.owner_session',
    'CREATE TABLE bengalina_auth.forbidden(id integer)',
    'CREATE SCHEMA forbidden',
    'CREATE TEMP TABLE forbidden(id integer)',
    'CREATE ROLE forbidden',
    'ALTER ROLE bengalina_auth_reader SUPERUSER',
    'ALTER TABLE bengalina_auth.owner OWNER TO bengalina_auth_reader',
    'SET ROLE phase1_cluster',
    'SELECT secret FROM unrelated.catalogue',
  ]) await assert.rejects(reader.query(sql), { code: '42501' }, sql)
  await assert.rejects(anonymous.query('SELECT id FROM bengalina_auth.owner'), { code: '42501' })
})

test('database query and fresh connection failures become sanitized unavailability', async () => {
  const isolated = connectPostgresOwnerSessions({ port, password: config.password, pin, now: () => now })
  await admin.query('REVOKE USAGE ON SCHEMA bengalina_auth FROM bengalina_auth_reader')
  try {
    assert.deepEqual(await isolated.guard(async () => evidence)(handle), { allowed: false, reason: 'unavailable' })
  } finally {
    await admin.query('GRANT USAGE ON SCHEMA bengalina_auth TO bengalina_auth_reader')
    await isolated.close()
  }
  const disconnected = connectPostgresOwnerSessions({ port, password: config.password, pin, now: () => now })
  await admin.query('REVOKE CONNECT ON DATABASE bengalina_p2_test FROM bengalina_auth_reader')
  try {
    assert.deepEqual(await disconnected.guard(async () => evidence)(handle), { allowed: false, reason: 'unavailable' })
  } finally {
    await admin.query('GRANT CONNECT ON DATABASE bengalina_p2_test TO bengalina_auth_reader')
    await disconnected.close()
  }
})

test('database persistently stores only the digest and the statement log contains no raw handle', async () => {
  assert.equal((await repo.guard(async () => evidence)(handle)).allowed, true)
  const { rows } = await admin.query('SELECT * FROM bengalina_auth.owner_session')
  assert.equal(rows[0].handle_digest, digest)
  assert.equal(JSON.stringify(rows).includes(handle), false)
  const log = await readFile(logPath, 'utf8')
  assert.equal(log.includes('WHERE s.handle_digest = $1'), true)
  assert.equal(log.includes(digest), true)
  assert.equal(log.includes(handle), false)
})

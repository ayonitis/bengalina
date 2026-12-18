import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { createOwnerGuard } from '../server/auth/require-owner.ts'

const minute = 60_000
const now = 10_000 * minute
const handle = 'a'.repeat(43)
const owner = { id: 'owner', issuer: 'https://fixture.invalid/auth/v1', enabled: true, epoch: 7 }
const session = {
  ownerId: owner.id,
  epoch: owner.epoch,
  purpose: 'owner' as const,
  providerSessionId: 'provider-session',
  factorId: 'verified-factor',
  startedAt: now - 2 * minute,
  lastActiveAt: now - minute,
  mfaAt: now - 2 * minute,
}
const evidence = {
  issuer: owner.issuer,
  ownerId: owner.id,
  providerSessionId: session.providerSessionId,
  factorId: session.factorId,
  aal: 2 as const,
  active: true as const,
}
const invalid = { allowed: false, reason: 'invalid' }
const unavailable = { allowed: false, reason: 'unavailable' }
const defaults = {
  load: async () => ({ owner, session }),
  verify: async () => evidence,
  now: () => now,
}

test('a current bound owner session returns only public authorization context', async () => {
  const loaded: string[] = []
  const guard = createOwnerGuard({
    ...defaults,
    load: async (digest) => { loaded.push(digest); return { owner, session } },
  })
  assert.deepEqual(await guard(handle, { sensitive: true }), {
    allowed: true,
    ownerId: owner.id,
    sessionId: session.providerSessionId,
    epoch: owner.epoch,
  })
  const digest = createHash('sha256').update(handle).digest('hex')
  assert.deepEqual(loaded, [digest, digest])
})

test('malformed handles are denied without invoking the session repository', async () => {
  let loaded = false
  const guard = createOwnerGuard({ ...defaults, load: async () => { loaded = true; return null } })
  for (const malformed of ['', 'short', 'a'.repeat(42) + '/']) {
    assert.deepEqual(await guard(malformed), invalid)
  }
  assert.equal(loaded, false)
})

test('missing, disabled and stale-epoch owner sessions fail closed', async () => {
  for (const value of [
    null,
    { owner: { ...owner, enabled: false }, session },
    { owner: { ...owner, epoch: owner.epoch + 1 }, session },
    { owner, session: { ...session, ownerId: 'other' } },
    { owner, session: { ...session, purpose: 'pre-auth' as const } },
    { owner, session: { ...session, purpose: 'recovery' as const } },
  ]) {
    const guard = createOwnerGuard({ ...defaults, load: async () => value })
    assert.deepEqual(await guard(handle), invalid)
  }
})

test('provider evidence must match exact issuer, owner, provider session and factor', async () => {
  for (const value of [
    null,
    { ...evidence, issuer: 'https://other.invalid/auth/v1' },
    { ...evidence, ownerId: 'other' },
    { ...evidence, providerSessionId: 'other' },
    { ...evidence, factorId: 'other' },
    { ...evidence, active: false },
    { ...evidence, aal: 1 },
  ]) {
    const guard = createOwnerGuard({ ...defaults, verify: async () => value })
    assert.deepEqual(await guard(handle), invalid)
  }
})

test('idle, absolute, and recent MFA limits reject at their exact boundaries', async () => {
  for (const [elapsed, options] of [
    [{ startedAt: now - 31 * minute, lastActiveAt: now - 30 * minute, mfaAt: now - 31 * minute }, {}],
    [{ startedAt: now - 480 * minute }, {}],
    [{ startedAt: now - 11 * minute, mfaAt: now - 10 * minute }, { sensitive: true }],
  ] as const) {
    const guard = createOwnerGuard({
      ...defaults, load: async () => ({ owner, session: { ...session, ...elapsed } }),
    })
    assert.deepEqual(await guard(handle, options), invalid)
  }
})

test('local revocation during provider verification wins over successful evidence', async () => {
  let revoked = false
  const guard = createOwnerGuard({
    ...defaults,
    load: async () => revoked ? null : { owner, session },
    verify: async () => { revoked = true; return evidence },
  })
  assert.deepEqual(await guard(handle), invalid)
})

test('repository and provider outages produce a sanitized unavailable result', async () => {
  async function fail() { throw new Error('synthetic internal diagnostic') }
  for (const dependencies of [
    { ...defaults, load: fail },
    { ...defaults, verify: fail },
  ]) {
    const guard = createOwnerGuard(dependencies)
    assert.deepEqual(await guard(handle), unavailable)
  }
})

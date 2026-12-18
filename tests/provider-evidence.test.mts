import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { createOwnerSessionRepository } from '../server/auth/owner-session-repository.ts'
import { createProviderEvidenceAdapter, type ProviderEvidenceSource } from '../server/auth/provider-evidence.ts'

const now = 600_000_000
const handle = 'Z'.repeat(43)
const digest = createHash('sha256').update(handle).digest('hex')
const issuer = 'https://fixture.invalid/auth/v1'
const owner = { id: 'owner', issuer, enabled: true, epoch: 7 }
const session = {
  ownerId: owner.id, epoch: owner.epoch, purpose: 'owner' as const,
  providerSessionId: 'provider-session', factorId: 'factor',
  startedAt: now - 100, lastActiveAt: now - 10, mfaAt: now - 100,
  revokedAt: null as number | null, expiresAt: now + 60_000,
}
const observation = {
  issuer, subject: owner.id, sessionId: session.providerSessionId, active: true,
  aal: 2, factorId: session.factorId, factorVerified: true,
  observedAt: now, expiresAt: now + 30_000,
}
const pin = { issuer, ownerId: owner.id }
const invalid = { allowed: false, reason: 'invalid' }
const unavailable = { allowed: false, reason: 'unavailable' }
function fixture(source: ProviderEvidenceSource, timeoutMs = 3000) {
  const state = { owner, session, time: now }
  const clock = () => state.time
  const repository = createOwnerSessionRepository({
    pin: { issuer, id: owner.id }, now: clock,
    read: async key => key === digest ? { owner: state.owner, session: state.session } : null,
  })
  const verify = createProviderEvidenceAdapter({ pin, source, now: clock, timeoutMs })
  return { state, authorize: repository.guard(verify), verify }
}

test('verified provider identity, active session and exact MFA produce only guard evidence', async () => {
  const { authorize, verify } = fixture(async (binding, signal) => {
    assert.deepEqual(binding, { issuer, subject: owner.id, sessionId: session.providerSessionId })
    assert.equal(signal.aborted, false)
    return { ...observation, accessToken: 'synthetic-secret-never-returned' }
  })
  // Additional provider fields are ignored and cannot enter the authorization decision.
  assert.deepEqual(await verify(session, owner), {
    issuer, ownerId: owner.id, providerSessionId: session.providerSessionId,
    factorId: session.factorId, active: true, aal: 2, validUntil: now + 3000,
  })
  assert.deepEqual(await authorize(handle), {
    allowed: true, ownerId: owner.id, sessionId: session.providerSessionId, epoch: owner.epoch,
  })
})

test('wrong issuer, subject, session, assurance, factor or liveness deny authorization', async () => {
  for (const fields of [
    { issuer: 'https://other.invalid/auth/v1' }, { subject: 'wrong' }, { sessionId: 'wrong' },
    { aal: 1 }, { aal: '2' }, { factorId: undefined }, { factorId: 'wrong' },
    { factorVerified: false }, { factorVerified: undefined }, { active: false }, { active: 'true' },
  ]) {
    assert.deepEqual(await fixture(async () => ({ ...observation, ...fields })).authorize(handle), invalid)
  }
})

test('missing, malformed, stale, future and expired responses deny authorization', async () => {
  for (const value of [
    null, undefined, [], {}, 'unexpected',
    { ...observation, observedAt: now - 1 }, { ...observation, observedAt: now + 1 },
    { ...observation, observedAt: NaN }, { ...observation, expiresAt: now },
    { ...observation, expiresAt: undefined }, { ...observation, expiresAt: Infinity },
  ]) {
    assert.deepEqual(await fixture(async () => value).authorize(handle), invalid)
  }
})

test('provider failure is sanitized without logging secrets or exposing the handle', async ({ mock }) => {
  const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map(level =>
    mock.method(console, level, () => {}),
  )
  const sentinel = 'synthetic-provider-secret'
  const { authorize, verify } = fixture(async () => { throw new Error(sentinel + handle) })
  await assert.rejects(() => verify(session, owner), { message: 'Provider verification unavailable' })
  assert.deepEqual(await authorize(handle), unavailable)
  assert.ok(logs.every(log => log.mock.callCount() === 0))
})

test('timeout denies even if source ignores cancellation, and aborts its signal', async () => {
  let observedSignal: AbortSignal | undefined
  const { authorize } = fixture(async (_binding, signal) => {
    observedSignal = signal
    return new Promise(() => {})
  }, 10)
  assert.deepEqual(await authorize(handle), unavailable)
  assert.equal(observedSignal?.aborted, true)
})

test('expiry during the final local reload denies authorization', async () => {
  let time = now
  let reads = 0
  const clock = () => time
  const repository = createOwnerSessionRepository({
    pin: { issuer, id: owner.id }, now: clock,
    read: async () => { if (++reads === 2) time += 20; return { owner, session } },
  })
  const verify = createProviderEvidenceAdapter({
    pin, source: async () => ({ ...observation, expiresAt: now + 20 }), now: clock,
  })
  assert.deepEqual(await repository.guard(verify)(handle), invalid)
})

test('revocation and owner or session epoch changes during verification win', async () => {
  for (const change of ['revoked', 'owner-epoch', 'session-epoch']) {
    const run = fixture(async () => {
      if (change === 'revoked') run.state.session = { ...session, revokedAt: now }
      if (change === 'owner-epoch') run.state.owner = { ...owner, epoch: 8 }
      if (change === 'session-epoch') run.state.session = { ...session, epoch: 8 }
      return observation
    })
    assert.deepEqual(await run.authorize(handle), invalid)
  }
})

test('browser claims cannot invoke the provider and a mismatched server pin denies', async () => {
  let calls = 0
  const { authorize, verify } = fixture(async () => { calls++; return observation })
  assert.deepEqual(await authorize({ handle, ...observation }), invalid)
  assert.equal(await verify(session, { ...owner, issuer: 'https://other.invalid/auth/v1' }), null)
  assert.equal(calls, 0)
})

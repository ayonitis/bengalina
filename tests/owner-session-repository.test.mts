import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { createOwnerSessionRepository } from '../server/auth/owner-session-repository.ts'

const minute = 60_000
const now = 10_000 * minute
const handle = 'A'.repeat(43)
const digest = createHash('sha256').update(handle).digest('hex')
const pin = { id: 'owner', issuer: 'https://fixture.invalid/auth/v1' }
const owner = { ...pin, enabled: true, epoch: 7 }
const session = {
  ownerId: owner.id, epoch: 7, purpose: 'owner' as const,
  providerSessionId: 'session', factorId: 'factor', startedAt: now - minute,
  lastActiveAt: now - minute, mfaAt: now - minute, expiresAt: now + minute,
  revokedAt: null as number | null,
}
const row = { owner, session }
const repository = (read: Parameters<typeof createOwnerSessionRepository>[0]['read']) =>
  createOwnerSessionRepository({ pin, read, now: () => now })

test('lookup projects only bound owner and active session evidence', async () => {
  const repo = repository(async key => {
    assert.equal(key, digest)
    return { owner: { ...owner, unrelated: 'private' }, session: { ...session, unrelated: 'private' } }
  })
  assert.deepEqual(await repo.load(digest), {
    owner,
    session: { ...session, idleExpiresAt: now + 29 * minute, absoluteExpiresAt: now + 479 * minute },
  })
})

test('unknown digests and malformed raw handles fail closed', async () => {
  const keys: string[] = []
  const repo = repository(async key => { keys.push(key); return null })
  assert.equal(await repo.load(handle), null)
  assert.equal(await repo.load(digest), null)
  assert.deepEqual(keys, [digest])
})

test('missing, disabled, unpinned, mismatched and revoked records are denied', async () => {
  for (const record of [
    null,
    { ...row, owner: null },
    { ...row, session: null },
    { ...row, owner: { ...owner, enabled: false } },
    { ...row, owner: { ...owner, id: 'other' } },
    { ...row, owner: { ...owner, issuer: 'https://other.invalid/auth/v1' } },
    { ...row, session: { ...session, ownerId: 'other' } },
    { ...row, owner: { ...owner, epoch: 8 } },
    { ...row, session: { ...session, epoch: 8 } },
    { ...row, session: { ...session, revokedAt: now } },
  ]) {
    assert.equal(await repository(async () => record).load(digest), null)
  }
})

test('explicit, idle and absolute expiration deny at the deadline', async () => {
  for (const patch of [
    { expiresAt: now },
    { startedAt: now - 31 * minute, lastActiveAt: now - 30 * minute },
    { startedAt: now - 480 * minute },
  ]) {
    assert.equal(await repository(async () => ({ owner, session: { ...session, ...patch } })).load(digest), null)
  }
})

test('storage failure is sanitized and guard fails closed', async () => {
  const repo = repository(async () => { throw new Error('private driver detail') })
  await assert.rejects(repo.load(digest), { message: 'Owner session storage unavailable' })
  assert.deepEqual(await repo.guard(async () => null)(handle), { allowed: false, reason: 'unavailable' })
})

test('guard sends only digest and denies revocation or epoch changes during verification', async () => {
  for (const invalidate of ['none', 'revoke', 'epoch']) {
    let snapshot = row
    const reads: string[] = []
    const repo = repository(async key => { reads.push(key); return snapshot })
    const decision = await repo.guard(async () => {
      if (invalidate === 'revoke') snapshot = { ...row, session: { ...session, revokedAt: now } }
      if (invalidate === 'epoch') snapshot = { ...row, owner: { ...owner, epoch: 8 } }
      return {
        issuer: pin.issuer, ownerId: pin.id, providerSessionId: session.providerSessionId,
        factorId: session.factorId, aal: 2, active: true,
      }
    })(handle)
    assert.equal(decision.allowed, invalidate === 'none')
    assert.deepEqual(reads, [digest, digest])
    assert.equal(JSON.stringify(decision).includes(handle), false)
  }
})

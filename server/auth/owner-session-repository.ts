import { createOwnerGuard, type OwnerGuardDependencies } from './require-owner.ts'

type Load = OwnerGuardDependencies['load']
type Snapshot = NonNullable<Awaited<ReturnType<Load>>>
type StoredSnapshot = {
  owner: Snapshot['owner'] | null
  session: (Snapshot['session'] & { expiresAt: number; revokedAt: number | null }) | null
}
type PrivateReader = (digest: string) => Promise<StoredSnapshot | null>
const minute = 60_000

export function createOwnerSessionRepository({
  pin, read, now = Date.now,
}: {
  pin: Readonly<Pick<Snapshot['owner'], 'id' | 'issuer'>>
  // Read the owner and session together from authoritative server storage, without caching.
  read: PrivateReader
  now?: () => number
}) {
  const { id, issuer } = pin
  async function load(digest: string) {
    if (!id || !issuer || typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) return null
    let row: StoredSnapshot | null
    try {
      row = await read(digest)
    } catch {
      throw new Error('Owner session storage unavailable')
    }
    if (!row) return null

    const { owner, session } = row
    if (!owner || !session || owner.id !== id || owner.issuer !== issuer || owner.enabled !== true
      || !Number.isSafeInteger(owner.epoch) || owner.epoch < 0
      || session.ownerId !== id || session.epoch !== owner.epoch || session.purpose !== 'owner'
      || !session.providerSessionId || !session.factorId || session.revokedAt !== null) return null
    const { startedAt, lastActiveAt, mfaAt, expiresAt } = session
    const time = now()
    if (![startedAt, lastActiveAt, mfaAt, expiresAt, time].every(Number.isSafeInteger)
      || startedAt > lastActiveAt || lastActiveAt > time || startedAt > mfaAt || mfaAt > time) return null
    const idleExpiresAt = lastActiveAt + 30 * minute
    const absoluteExpiresAt = startedAt + 8 * 60 * minute
    if (time >= Math.min(expiresAt, idleExpiresAt, absoluteExpiresAt)) return null

    return {
      owner: { id, issuer, enabled: true, epoch: owner.epoch },
      session: {
        ownerId: id, epoch: session.epoch, purpose: 'owner' as const,
        providerSessionId: session.providerSessionId, factorId: session.factorId,
        startedAt, lastActiveAt, mfaAt, expiresAt, idleExpiresAt, absoluteExpiresAt, revokedAt: null,
      },
    }
  }

  return {
    load,
    guard: (verify: OwnerGuardDependencies['verify']) => createOwnerGuard({ load, verify, now }),
  }
}

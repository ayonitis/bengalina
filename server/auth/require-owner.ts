import { createHash } from 'node:crypto'

type Owner = Readonly<{ id: string; issuer: string; enabled: boolean; epoch: number }>
type Session = Readonly<{
  ownerId: string
  epoch: number
  purpose: 'owner' | 'pre-auth' | 'recovery'
  providerSessionId: string
  factorId: string
  startedAt: number
  lastActiveAt: number
  mfaAt: number
}>
type Snapshot = Readonly<{ owner: Owner; session: Session }>
type Evidence = Readonly<{
  issuer: string
  ownerId: string
  providerSessionId: string
  factorId: string
  aal: number
  active: boolean
  validUntil?: number
}>
export type OwnerGuardDependencies = {
  // Resolve the digest and server-pinned owner from fresh, authoritative storage.
  load: (handleDigest: string) => Promise<Snapshot | null>
  // A provider adapter must independently verify identity, liveness and the exact challenged factor.
  verify: (session: Session, owner: Owner) => Promise<Evidence | null>
  now?: () => number
}
type Decision =
  | { allowed: true; ownerId: string; sessionId: string; epoch: number }
  | { allowed: false; reason: 'invalid' | 'unavailable' }

const minute = 60_000

function eligible({ owner, session }: Snapshot, time: number, sensitive: boolean) {
  return owner.enabled === true && !!owner.id && !!owner.issuer
    && Number.isSafeInteger(owner.epoch) && owner.epoch >= 0
    && session.ownerId === owner.id && session.epoch === owner.epoch
    && session.purpose === 'owner' && !!session.providerSessionId && !!session.factorId
    && [time, session.startedAt, session.lastActiveAt, session.mfaAt].every(Number.isSafeInteger)
    && session.startedAt <= session.lastActiveAt && session.lastActiveAt <= time
    && session.startedAt <= session.mfaAt && session.mfaAt <= time
    && time - session.startedAt < 8 * 60 * minute
    && time - session.lastActiveAt < 30 * minute
    && (!sensitive || time - session.mfaAt < 10 * minute)
}

export function createOwnerGuard({ load, verify, now = Date.now }: OwnerGuardDependencies) {
  return async function requireOwner(
    handle: unknown,
    { sensitive = false }: { sensitive?: boolean } = {},
  ): Promise<Decision> {
    const invalid = { allowed: false, reason: 'invalid' } as const
    if (typeof handle !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(handle)) return invalid

    try {
      const digest = createHash('sha256').update(handle).digest('hex')
      const initial = await load(digest)
      if (!initial) return invalid
      const owner = Object.freeze({ ...initial.owner })
      const session = Object.freeze({ ...initial.session })
      if (!eligible({ owner, session }, now(), sensitive)) return invalid

      const evidence = await verify(session, owner)
      if (!evidence || evidence.active !== true || evidence.aal !== 2
        || evidence.issuer !== owner.issuer || evidence.ownerId !== owner.id
        || evidence.providerSessionId !== session.providerSessionId || evidence.factorId !== session.factorId) return invalid

      // This is a fresh authorization check. Future writes must also recheck at commit.
      const current = await load(digest)
      const currentTime = now()
      if (!current || !eligible(current, currentTime, sensitive)
        || (evidence.validUntil !== undefined
          && (!Number.isSafeInteger(evidence.validUntil) || currentTime >= evidence.validUntil))
        || current.owner.id !== owner.id || current.owner.issuer !== owner.issuer
        || current.owner.epoch !== owner.epoch
        || current.session.providerSessionId !== session.providerSessionId
        || current.session.factorId !== session.factorId
        || current.session.startedAt !== session.startedAt || current.session.mfaAt !== session.mfaAt) return invalid

      return { allowed: true, ownerId: owner.id, sessionId: session.providerSessionId, epoch: owner.epoch }
    } catch {
      return { allowed: false, reason: 'unavailable' }
    }
  }
}

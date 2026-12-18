import { setTimeout as delay } from 'node:timers/promises'
import type { OwnerGuardDependencies } from './require-owner.ts'

type ProviderBinding = Readonly<{ issuer: string; subject: string; sessionId: string }>

export type ProviderEvidenceSource = (
  binding: ProviderBinding,
  signal: AbortSignal,
) => Promise<unknown>

type VerifiedObservation = {
  issuer: string
  subject: string
  sessionId: string
  active: true
  aal: 2
  factorId: string
  factorVerified: true
  observedAt: number
  expiresAt: number
}

// The source must independently verify provider identity, current session liveness,
// assurance, and the verified factor bound to that session. This is a normalized
// server contract, not a Supabase response or a browser claims format.
export function createProviderEvidenceAdapter({
  pin, source, now = Date.now, timeoutMs = 3000,
}: {
  pin: Readonly<{ issuer: string; ownerId: string }>
  source: ProviderEvidenceSource
  now?: () => number
  timeoutMs?: number
}): OwnerGuardDependencies['verify'] {
  const { issuer, ownerId } = pin
  if (!/^https:\/\/[A-Za-z0-9.-]+\/auth\/v1$/.test(issuer) || !ownerId
    || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) {
    throw new Error('Invalid provider verification configuration')
  }

  return async (session, owner) => {
    if (owner.id !== ownerId || owner.issuer !== issuer || session.ownerId !== ownerId
      || !session.providerSessionId || !session.factorId) return null

    const startedAt = now()
    if (!Number.isSafeInteger(startedAt)) return null
    const controller = new AbortController()
    try {
      const binding = Object.freeze({ issuer, subject: ownerId, sessionId: session.providerSessionId })
      const timeout = delay(timeoutMs, undefined, { signal: controller.signal }).then(() => {
        throw new Error('Provider verification timed out')
      })
      const result = await Promise.race([Promise.resolve().then(() => source(binding, controller.signal)), timeout])
      const time = now()
      if (!result || typeof result !== 'object' || Array.isArray(result)) return null
      const evidence = result as Partial<VerifiedObservation>
      const { observedAt, expiresAt } = evidence
      if (evidence.issuer !== issuer || evidence.subject !== ownerId
        || evidence.sessionId !== session.providerSessionId || evidence.active !== true
        || evidence.aal !== 2 || evidence.factorVerified !== true || evidence.factorId !== session.factorId
        || typeof observedAt !== 'number' || typeof expiresAt !== 'number'
        || ![observedAt, expiresAt, time].every(Number.isSafeInteger)
        || observedAt < startedAt || observedAt > time || time >= expiresAt || time - startedAt >= timeoutMs) return null
      return {
        issuer, ownerId, providerSessionId: session.providerSessionId, factorId: session.factorId,
        aal: 2, active: true, validUntil: Math.min(expiresAt, startedAt + timeoutMs),
      }
    } catch {
      throw new Error('Provider verification unavailable')
    } finally {
      controller.abort()
    }
  }
}

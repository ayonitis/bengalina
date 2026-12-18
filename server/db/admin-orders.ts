import { createHash } from 'node:crypto'
import { connectPostgresOwnerSessions } from '../auth/postgres-owner-session.ts'
import { createProviderEvidenceAdapter, type ProviderEvidenceSource } from '../auth/provider-evidence.ts'
import type { OwnerGuardDependencies } from '../auth/require-owner.ts'
import { databaseSettings, withDatabase } from './environment.ts'
import type { AdminOrder, AdminOrderAction } from '../../lib/admin-order.ts'

const actions = new Set(['Confirmed','Processing','Shipped','Delivered','Cancelled'])
export class OrderOperationError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
function denied(reason: 'invalid' | 'unavailable'): never {
  if (reason === 'unavailable') throw new OrderOperationError(503, 'Owner verification is unavailable.')
  throw new OrderOperationError(403, 'Owner authorization is required.')
}

export function createAdminOrders({
  pin, source, readerPassword,
}: {
  pin: Readonly<{ issuer: string; ownerId: string }>
  source: ProviderEvidenceSource
  readerPassword: string
}) {
  const target = databaseSettings('orderOperator')
  if (target.database === 'bengalina_p1_restore') throw new Error('Recovery database is unavailable for order operations')
  const repository = connectPostgresOwnerSessions({
    port: target.port, database: target.database, password: readerPassword,
    pin: { id: pin.ownerId, issuer: pin.issuer },
  })
  const verify = createProviderEvidenceAdapter({ pin, source })

  async function list(handle: unknown): Promise<AdminOrder[]> {
    const decision = await repository.guard(verify)(handle)
    if (!decision.allowed) denied(decision.reason)
    return withDatabase('orderOperator', async client => {
      const { rows } = await client.query<{ reference: string; status: string; created_at: Date; total_minor: string }>(
        'SELECT reference,status,created_at,total_minor FROM bengalina_checkout.admin_order_list()',
      )
      return rows.map(row => ({ reference: row.reference, status: row.status,
        createdAt: row.created_at.toISOString(), total: Number(row.total_minor) / 100 }))
    })
  }

  async function transition(handle: unknown, reference: unknown, action: unknown) {
    if (typeof reference !== 'string' || !/^BG-[A-F0-9]{24}$/.test(reference)
      || typeof action !== 'string' || !actions.has(action)) throw new OrderOperationError(400, 'Invalid order action.')

    type Binding = Parameters<OwnerGuardDependencies['verify']>[0]
    const checked: { session?: Binding; validUntil?: number } = {}
    const authorize = repository.guard(async (session, owner) => {
      const evidence = await verify(session, owner)
      if (evidence?.validUntil !== undefined) {
        checked.session = session
        checked.validUntil = evidence.validUntil
      }
      return evidence
    })
    const decision = await authorize(handle, { sensitive: true })
    if (!decision.allowed) denied(decision.reason)
    const session = checked.session
    if (!session || checked.validUntil === undefined || typeof handle !== 'string') denied('unavailable')

    try {
      return await withDatabase('orderOperator', async client => {
        // The database function locks and rechecks authorization, then changes status,
        // releases stock if applicable, and appends audit in one statement/transaction.
        const { rows } = await client.query<{ status: AdminOrderAction }>(
          'SELECT bengalina_checkout.admin_transition($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) AS status',
          [reference, action, createHash('sha256').update(handle).digest('hex'),
            decision.ownerId, pin.issuer, decision.epoch, decision.sessionId, session.factorId,
            session.startedAt, session.mfaAt, checked.validUntil],
        )
        return { status: rows[0].status }
      })
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : null
      if (code === 'P2004') denied('invalid')
      if (code === 'P2005') throw new OrderOperationError(404, 'Order not found.')
      if (code === 'P2006') throw new OrderOperationError(409, 'Order status changed or this action is unavailable.')
      throw new OrderOperationError(503, 'Order operations are temporarily unavailable.')
    }
  }
  return { list, transition, close: repository.close }
}


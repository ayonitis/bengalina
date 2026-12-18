import pg, { type Pool } from 'pg'
import { createOwnerSessionRepository } from './owner-session-repository.ts'

type Settings = {
  port: number
  database?: 'bengalina_p2_test' | 'bengalina_p1_local' | 'bengalina_p1_test'
  password: string
  pin: Readonly<{ id: string; issuer: string }>
  now?: () => number
}

export function connectPostgresOwnerSessions({ port, password, pin, now, database = 'bengalina_p2_test' }: Settings) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !password
    || !['bengalina_p2_test', 'bengalina_p1_local', 'bengalina_p1_test'].includes(database)
    || process.env.NODE_ENV === 'production') throw new Error('Invalid local Phase 2 database configuration')

  const pool = new pg.Pool({
    host: '127.0.0.1', port, database, user: 'bengalina_auth_reader',
    password, ssl: false, max: 2, connectionTimeoutMillis: 3000, statement_timeout: 3000,
    query_timeout: 4000, options: '-c search_path=pg_catalog', application_name: 'bengalina-phase2-reader',
  })
  pool.on('error', () => { /* Idle disconnects are handled on the next authoritative read. */ })
  return { ...createPostgresRepository(pool, pin, now), close: () => pool.end() }
}

function createPostgresRepository(pool: Pool, pin: Settings['pin'], now: Settings['now']) {
  return createOwnerSessionRepository({
    pin, now,
    async read(digest) {
      const { rows } = await pool.query<{
        id: string; issuer: string; enabled: boolean; owner_epoch: number; session_epoch: number
        owner_id: string; provider_session_id: string; factor_id: string
        started_at: number; last_active_at: number; mfa_at: number; expires_at: number; revoked_at: number | null
      }>(`
        SELECT o.id, o.issuer, o.enabled, o.epoch AS owner_epoch, s.epoch AS session_epoch,
               s.owner_id, s.provider_session_id, s.factor_id,
               s.started_at::float8, s.last_active_at::float8, s.mfa_at::float8,
               least(s.expires_at, s.idle_expires_at, s.absolute_expires_at)::float8 AS expires_at,
               s.revoked_at::float8
          FROM bengalina_auth.owner_session s
          JOIN bengalina_auth.owner o ON o.id = s.owner_id
         WHERE s.handle_digest = $1
      `, [digest])
      const row = rows[0]
      if (!row) return null
      return {
        owner: { id: row.id, issuer: row.issuer, enabled: row.enabled, epoch: row.owner_epoch },
        session: {
          ownerId: row.owner_id, epoch: row.session_epoch, purpose: 'owner',
          providerSessionId: row.provider_session_id, factorId: row.factor_id,
          startedAt: row.started_at, lastActiveAt: row.last_active_at, mfaAt: row.mfa_at,
          expiresAt: row.expires_at, revokedAt: row.revoked_at,
        },
      }
    },
  })
}

import pg, { type Client } from 'pg'

export const databaseNames = {
  local: 'bengalina_p1_local',
  test: 'bengalina_p1_test',
  restore: 'bengalina_p1_restore',
} as const

export const databaseRoles = {
  migrate: 'bengalina_migrator',
  runtime: 'bengalina_runtime',
  checkout: 'bengalina_checkout',
  orderOperator: 'bengalina_order_operator',
  backup: 'bengalina_backup',
  restore: 'bengalina_restore',
  anon: 'bengalina_anon',
} as const

const variables = {
  migrate: 'BENGALINA_MIGRATION_DATABASE_URL',
  runtime: 'BENGALINA_RUNTIME_DATABASE_URL',
  checkout: 'BENGALINA_CHECKOUT_DATABASE_URL',
  orderOperator: 'BENGALINA_ORDER_OPERATOR_DATABASE_URL',
  backup: 'BENGALINA_BACKUP_DATABASE_URL',
  restore: 'BENGALINA_RESTORE_DATABASE_URL',
  anon: 'BENGALINA_ANON_DATABASE_URL',
} as const

type DatabaseEnvironment = keyof typeof databaseNames
type Purpose = keyof typeof databaseRoles
type DatabaseSettings = {
  environment: DatabaseEnvironment
  database: (typeof databaseNames)[DatabaseEnvironment]
  role: (typeof databaseRoles)[Purpose]
  port: number
  password: string
}

export function databaseSettings(
  purpose: Purpose,
  source: Readonly<Record<string, string | undefined>> = process.env,
): DatabaseSettings {
  const environment = source.BENGALINA_DB_ENV
  if (environment !== 'local' && environment !== 'test' && environment !== 'restore') {
    throw new Error('BENGALINA_DB_ENV must identify an approved local Phase 1 target.')
  }
  if (source.NODE_ENV === 'production') {
    throw new Error('Phase 1 database tools are disabled in production.')
  }
  if ((purpose === 'restore') !== (environment === 'restore') && purpose !== 'anon') {
    throw new Error('The requested database operation is not permitted for this environment.')
  }
  if (purpose === 'anon' && environment !== 'test') {
    throw new Error('The negative-test connection requires the isolated test database.')
  }
  const expectedPort = source.BENGALINA_DB_PORT ?? '55471'
  if (!/^\d{1,5}$/.test(expectedPort) || Number(expectedPort) < 1024 || Number(expectedPort) > 65535) {
    throw new Error('BENGALINA_DB_PORT must identify a non-system loopback port.')
  }

  const database = databaseNames[environment]
  const role = databaseRoles[purpose]
  const variable = variables[purpose]
  let url: URL
  let password: string
  try {
    url = new URL(source[variable] ?? '')
    password = decodeURIComponent(url.password)
  } catch {
    throw new Error(variable + ' must contain an approved local PostgreSQL connection.')
  }
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    url.port !== expectedPort ||
    url.pathname !== '/' + database ||
    url.username !== role ||
    !password ||
    /[\u0000-\u001f\u007f]/.test(password) ||
    url.search ||
    url.hash
  ) {
    throw new Error(variable + ' does not match the approved loopback target or database identity.')
  }
  return { environment, database, role, port: Number(expectedPort), password }
}

export async function withDatabase<T>(
  purpose: Exclude<Purpose, 'anon'>,
  task: (client: Client) => Promise<T>,
): Promise<T> {
  const settings = databaseSettings(purpose)
  const client = new pg.Client({
    host: '127.0.0.1',
    port: settings.port,
    database: settings.database,
    user: settings.role,
    password: settings.password,
    ssl: false,
    application_name: 'bengalina-phase1-' + purpose,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 30_000,
    query_timeout: 32_000,
    options: '-c search_path=pg_catalog',
  })
  try {
    await client.connect()
    const { rows } = await client.query<{
      database_name: string
      environment: string
      login_role: string
      effective_role: string
      host: string
      port: number
      restricted: boolean
      has_membership: boolean
    }>(`select current_database() as database_name, session_user as login_role,
       current_user as effective_role, environment, host(inet_server_addr()) as host,
       inet_server_port() as port,
       not (rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls or rolinherit) as restricted,
       exists (select from pg_auth_members m where m.member = r.oid) as has_membership
       from foundation_guard.target_identity
       join pg_roles r on r.rolname = session_user
       where singleton`)
    if (
      rows.length !== 1 ||
      rows[0].database_name !== settings.database ||
      rows[0].environment !== settings.environment ||
      rows[0].login_role !== settings.role ||
      rows[0].effective_role !== settings.role ||
      rows[0].host !== '127.0.0.1' ||
      rows[0].port !== settings.port ||
      !rows[0].restricted ||
      ((purpose === 'runtime' || purpose === 'backup' || purpose === 'checkout' || purpose === 'orderOperator') && rows[0].has_membership)
    ) {
      throw new Error('Database target guard rejected the connection.')
    }
    return await task(client)
  } finally {
    await client.end()
  }
}

export function reportDatabaseFailure(error: unknown) {
  // PostgreSQL messages can contain statement text, row values or connection details.
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null
  const suffix = typeof code === 'string' && /^[A-Z0-9]{5}$/.test(code) ? ' (' + code + ')' : ''
  process.stderr.write('Phase 1 database operation failed; verify target and configuration' + suffix + '.\n')
  process.exitCode = 1
}

import { fileURLToPath } from 'node:url'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { reportDatabaseFailure, withDatabase } from './environment.ts'

withDatabase('migrate', async (client) => {
  await client.query('SET ROLE bengalina_owner')
  const config = {
    migrationsFolder: fileURLToPath(new URL('./migrations/', import.meta.url)),
    migrationsSchema: 'bengalina_migrations',
  }
  // Hold the session advisory lock around Drizzle bookkeeping and DDL.
  await client.query('SELECT pg_advisory_lock(71345801)')
  try {
    const planned = readMigrationFiles(config)
    if (planned.some((entry, index) => index > 0 && entry.folderMillis <= planned[index - 1].folderMillis)) {
      throw new Error('Migration journal timestamps must increase.')
    }
    const { rows: [metadata] } = await client.query<{ exists: boolean }>(
      "select to_regclass('bengalina_migrations.__drizzle_migrations') is not null as exists",
    )
    if (metadata.exists) {
      const { rows: applied } = await client.query<{ hash: string; created_at: string }>(
        'select hash, created_at from bengalina_migrations.__drizzle_migrations order by id',
      )
      if (applied.some((row, index) => row.hash !== planned[index]?.hash || Number(row.created_at) !== planned[index]?.folderMillis)) {
        throw new Error('Migration metadata does not match the versioned journal.')
      }
    }
    await migrate(drizzle(client), config)
  } finally {
    await client.query('SELECT pg_advisory_unlock(71345801)')
  }
  console.log('Phase 1 versioned migrations applied.')
}).catch(reportDatabaseFailure)

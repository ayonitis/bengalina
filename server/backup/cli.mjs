import { backup, restore } from './archive.mjs'
import { databaseSettings, withDatabase } from '../db/environment.ts'

try {
  const [purpose, artifact, keyPath] = process.argv.slice(2)
  if ((purpose !== 'backup' && purpose !== 'restore') || !artifact || !keyPath || artifact === keyPath) {
    throw new Error('Usage: node server/backup/cli.mjs backup|restore <encrypted-artifact> <separate-key-file>')
  }
  const postgresBin = process.env.BENGALINA_PG_BIN
  if (!postgresBin) throw new Error('BENGALINA_PG_BIN is required')
  const settings = databaseSettings(purpose)
  const task = purpose === 'backup' ? backup : restore
  const result = await withDatabase(purpose, async (client) => {
    await client.query("SET TIME ZONE 'UTC'")
    return task(client, settings, postgresBin, keyPath, artifact)
  })
  console.log(JSON.stringify(result))
} catch {
  console.error('Phase 1 backup/restore refused or failed. Verify the local target, access and artifact.')
  process.exitCode = 1
}

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const header = Buffer.from('BENGALINA-PHASE1-GCM-1\0')
const archiveLimit = 32 * 1024 * 1024
const tables = ['categories','products','collections','product_collections','product_variants','product_media','inventory_balances','inventory_movements']
const time = () => new Date().toISOString()

function runTool(tool, pathname, connection, args, input) {
  try {
    return execFileSync(join(pathname, tool + '.exe'), args, {
      input, timeout: 30_000, maxBuffer: archiveLimit, windowsHide: true,
      env: {
        SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR,
        TEMP: process.env.TEMP, TMP: process.env.TMP,
        PGHOST: '127.0.0.1', PGPORT: String(connection.port),
        PGDATABASE: connection.database, PGUSER: connection.role, PGPASSWORD: connection.password,
        PGSSLMODE: 'disable', PGCONNECT_TIMEOUT: '4',
      },
      stdio: ['pipe','pipe','pipe'],
    })
  } catch {
    throw new Error(tool + ' failed (diagnostics suppressed to protect credentials)')
  }
}

async function snapshot(client) {
  const stats = []
  for (const table of tables) {
    const { rows: [result] } = await client.query(
      `select count(*)::integer as count, md5(coalesce(string_agg(row_hash, '' order by row_hash), '')) as fingerprint
       from (select md5(to_jsonb(t)::text) as row_hash from bengalina.${table} t) rows`,
    )
    stats.push([table, result])
  }
  const { rows: constraints } = await client.query(
    `select r.relname as relation, c.conname as name, c.contype as type, c.convalidated as valid, pg_get_constraintdef(c.oid) as definition
     from pg_constraint c join pg_class r on r.oid = c.conrelid join pg_namespace n on n.oid = r.relnamespace
     where n.nspname = 'bengalina' order by r.relname, c.conname`,
  )
  if (!constraints.some(item => item.type === 'f') || !constraints.every(item => item.valid)) {
    throw new Error('Schema integrity verification failed')
  }
  const { rows:[inventory] } = await client.query(
    `select coalesce(sum(b.on_hand),0)::text as units,
       count(*) filter (where b.variant_id is null or b.on_hand <> coalesce(m.units,0))::integer as mismatches
       from bengalina.product_variants v
       left join bengalina.inventory_balances b on b.variant_id = v.id
       left join (select variant_id, sum(delta) as units from bengalina.inventory_movements group by variant_id) m on m.variant_id = v.id`,
  )
  if (inventory.mismatches) throw new Error('Stock and ledger do not agree')
  return { tables: Object.fromEntries(stats), constraints, inventory }
}

function seal(payload, key) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  cipher.setAAD(header)
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()])
  return Buffer.concat([header, nonce, cipher.getAuthTag(), encrypted])
}

function unseal(file, key) {
  if (file.length < header.length + 28 || !file.subarray(0,header.length).equals(header)) {
    throw new Error('Unrecognized backup format')
  }
  const start = header.length
  const decipher = createDecipheriv('aes-256-gcm', key, file.subarray(start,start+12))
  decipher.setAAD(header)
  decipher.setAuthTag(file.subarray(start+12,start+28))
  try {
    return Buffer.concat([decipher.update(file.subarray(start+28)),decipher.final()])
  } catch {
    throw new Error('Backup authentication failed')
  }
}

export async function backup(client, connection, postgresBin, keyPath, artifact) {
  const startedAt = time()
  const clock = performance.now()
  const key = await readFile(keyPath)
  try {
    if (key.length !== 32) throw new Error('A separate 32-byte key file is required')
    const manifest = await snapshot(client)
    if (manifest.tables.products.count !== 30) throw new Error('Synthetic catalogue verification failed')
    const dump = runTool('pg_dump',postgresBin,connection,
      ['--no-password','--format=custom','--schema=bengalina','--no-acl','--no-owner'])
    // Detect changes across the dump window. Dedicated synthetic fixtures have no concurrent writers.
    if (JSON.stringify(manifest) !== JSON.stringify(await snapshot(client))) {
      throw new Error('Source changed while backing up')
    }
    await writeFile(artifact,seal(Buffer.from(JSON.stringify({source:connection.database,manifest,dump:dump.toString('base64')})),key),
      { flag:'wx', mode:0o600 })
    const sealed = await readFile(artifact)
    unseal(sealed,key)
    const altered = Buffer.from(sealed)
    altered[altered.length-1] ^= 1
    try { unseal(altered,key); throw new Error('Tamper test unexpectedly succeeded') }
    catch(error) { if (error.message !== 'Backup authentication failed') throw error }
    return {startedAt,finishedAt:time(),durationMs:Math.round(performance.now()-clock),authentication:'PASSED',tamperRejection:'PASSED',
      units:manifest.inventory.units, counts:Object.fromEntries(Object.entries(manifest.tables).map(([table,row])=>[table,row.count]))}
  } finally { key.fill(0) }
}

export async function restore(client, connection, postgresBin, keyPath, artifact) {
  const startedAt = time()
  const clock = performance.now()
  // The verified client holds this session lock until the CLI disconnects.
  await client.query('SELECT pg_advisory_lock(71345802)')
  const { rows:[target] } = await client.query("select current_database() as name, to_regnamespace('bengalina') is null as empty")
  if (target.name !== 'bengalina_p1_restore' || !target.empty) throw new Error('Restore requires the empty dedicated target')
  const key = await readFile(keyPath)
  try {
    if (key.length !== 32) throw new Error('A separate 32-byte key file is required')
    const sealed = await readFile(artifact)
    if (sealed.length > archiveLimit * 2) throw new Error('Backup exceeds the local restore size limit')
    const payload = JSON.parse(unseal(sealed,key).toString('utf8'))
    if (payload.source === target.name || !['bengalina_p1_local','bengalina_p1_test'].includes(payload.source)) {
      throw new Error('Backup source and restore target identity mismatch')
    }
    runTool('pg_restore',postgresBin,connection,
      ['--no-password','--single-transaction','--exit-on-error','--no-acl','--no-owner','--role=bengalina_restore_owner','--dbname='+target.name],
      Buffer.from(payload.dump,'base64'))
    await client.query('SET ROLE bengalina_restore_owner')
    const recovered = await snapshot(client)
    if (JSON.stringify(recovered) !== JSON.stringify(payload.manifest)) throw new Error('Recovered fingerprints or constraints differ')
    return {startedAt,finishedAt:time(),durationMs:Math.round(performance.now()-clock),target:target.name,
      dataFingerprints:'MATCH',constraints:recovered.constraints.length,units:recovered.inventory.units,
      counts:Object.fromEntries(Object.entries(recovered.tables).map(([table,row])=>[table,row.count]))}
  } finally { key.fill(0) }
}

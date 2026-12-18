import { withDatabase } from './environment.ts'

withDatabase('migrate', async client => {
  await client.query('SET ROLE bengalina_owner')
  await client.query('SELECT bengalina_checkout.expire_orders()')
}).catch(() => {
  process.stderr.write('Unable to expire local checkout reservations.\n')
  process.exitCode = 1
})

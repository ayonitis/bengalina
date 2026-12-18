import { connection } from 'next/server'
import Store from '../components/store'
import { DemoProvider } from '../lib/demo'
import { listCatalogue } from '../server/db/catalogue'

export default async function Storefront({ segments }: { segments: string[] }) {
  const source = process.env.BENGALINA_CATALOGUE_SOURCE ?? 'demo'
  if (source === 'demo') return <Store segments={segments} />
  await connection()
  const products = source === 'postgres' ? await listCatalogue().catch(() => null) : null
  if (!products) return <main className="store-frame"><h1>Catalogue unavailable</h1><p>Please try again later.</p></main>
  return <DemoProvider catalogue={products}><Store segments={segments} /></DemoProvider>
}

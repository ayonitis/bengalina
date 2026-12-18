import { createHash } from 'node:crypto'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'
import { products as prototypeProducts, seed } from '../../lib/seed.ts'
import { reportDatabaseFailure, withDatabase } from './environment.ts'
import { categories, collections, media, movements, productCollections, products, variants } from './schema.ts'

function stableId(key: string) {
  const value = createHash('sha256').update('bengalina:phase1:catalogue:v1:' + key).digest()
  value[6] = (value[6] & 0x0f) | 0x80
  value[8] = (value[8] & 0x3f) | 0x80
  const hex = value.toString('hex', 0, 16)
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const categoryId = (department: string, name: string) => stableId('category:' + department + ':' + slug(name))
const productId = (legacyProductId: string) => stableId('product:' + legacyProductId)
const variantId = (legacyProductId: string, legacyVariantId: string) => stableId('variant:' + legacyProductId + ':' + legacyVariantId)
const toMinor = (wholeTaka: number) => BigInt(wholeTaka) * 100n
const templateCollections = [
  { slug: 'new-arrivals', name: 'New Arrivals', matches: (p: (typeof prototypeProducts)[number]) => p.newArrival },
  { slug: 'best-sellers', name: 'Best Sellers', matches: (p: (typeof prototypeProducts)[number]) => p.bestSeller },
]

const seededCategories = Object.entries(seed.categories).flatMap(([department, types]) =>
  types.map((name) => ({ id: categoryId(department, name), department, slug: slug(name), name })),
)
const seededProducts = prototypeProducts.map((p) => ({
  id: productId(p.id), slug: p.id, categoryId: categoryId(p.department, p.category),
  name: p.name, description: p.description, material: p.material, fit: p.fit, care: p.care, published: p.published,
}))
const seededCollections = templateCollections.map(({ slug, name }) => ({ id: stableId('collection:' + slug), slug, name }))
const seededMemberships = templateCollections.flatMap((c) => prototypeProducts.filter(c.matches).map((p, rank) => ({
  productId: productId(p.id), collectionId: stableId('collection:' + c.slug), rank,
})))
const seededVariants = prototypeProducts.flatMap((p) => p.variants.map((v) => ({
  id: variantId(p.id, v.id), productId: productId(p.id), sku: v.sku.toUpperCase(),
  color: v.color, colorHex: v.colorHex, size: v.size, priceMinor: toMinor(p.price), costMinor: toMinor(p.cost),
  salePriceMinor: p.salePrice === null ? null : toMinor(p.salePrice),
})))
const seededMedia = prototypeProducts.flatMap((p) => [...new Set(p.images)].map((reference, ordinal) => ({
  id: stableId('media:' + p.id + ':' + ordinal), productId: productId(p.id), objectKey: reference.replace(/^\//, ''),
  altText: p.name + (ordinal ? ' detail' : ''), ordinal,
})))
const seededMovements = prototypeProducts.flatMap((p) => p.variants.filter((v) => v.stock > 0).map((v) => {
  const id = variantId(p.id, v.id)
  return {
    id: stableId('opening:' + id), operationKey: 'synthetic-catalogue-opening:v1:' + id,
    variantId: id, delta: v.stock, actor: 'synthetic-catalogue-seed', reason: 'synthetic opening stock',
    occurredAt: new Date('2026-01-01T00:00:00Z'),
  }
}))

withDatabase('migrate', async (client) => {
  await client.query('SET ROLE bengalina_owner')
  await drizzle(client).transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(71345801)`)
    await tx.insert(categories).values(seededCategories).onConflictDoNothing({ target: categories.id })
    await tx.insert(products).values(seededProducts).onConflictDoNothing({ target: products.id })
    await tx.insert(collections).values(seededCollections).onConflictDoNothing({ target: collections.id })
    await tx.insert(productCollections).values(seededMemberships).onConflictDoNothing({ target: [productCollections.productId, productCollections.collectionId] })
    await tx.insert(variants).values(seededVariants).onConflictDoNothing({ target: variants.id })
    await tx.insert(media).values(seededMedia).onConflictDoNothing({ target: media.id })
    await tx.insert(movements).values(seededMovements).onConflictDoNothing({ target: movements.operationKey })
  })
  console.log('Synthetic catalogue seed applied (insert-only).')
}).catch(reportDatabaseFailure)


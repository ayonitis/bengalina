import assert from 'node:assert/strict'
import test from 'node:test'
import { findCatalogueProduct, listCatalogue } from './catalogue.ts'
import { cartItems, money, type Variant } from '../../lib/model.ts'
import { seed } from '../../lib/seed.ts'

if (process.env.BENGALINA_DB_ENV !== 'test') throw new Error('Catalogue integration tests require the isolated Phase 1 test database')

test('lists published products and resolves exact detail by legacy slug or UUID', async () => {
  const products = await listCatalogue()
  assert.equal(products.length, seed.products.filter(product => product.published).length)
  const detail = await findCatalogueProduct('the-everyday-tee')
  assert.ok(detail?.catalogueId)
  assert.deepEqual(await findCatalogueProduct(detail.catalogueId), detail)
  assert.equal(await findCatalogueProduct('missing-fixture'), null)
})

test('filters real category and collection membership', async () => {
  const category = await listCatalogue({ category: 't-shirts' })
  assert.ok(category.length > 0 && category.every(product => product.category.toLowerCase() === 't-shirts'))
  const collection = await listCatalogue({ collection: 'new-arrivals' })
  assert.ok(collection.length > 0 && collection.every(product => product.newArrival))
  assert.deepEqual(await listCatalogue({ collection: 'missing-fixture' }), [])
})

test('projects active variants, stock, media and BDT without private costs', async () => {
  const product = await findCatalogueProduct('the-everyday-tee')
  const fixture = seed.products.find(item => item.id === 'the-everyday-tee')
  assert.ok(product && fixture)
  assert.deepEqual(product.images, [...new Set(fixture.images)])
  for (const variant of product.variants) {
    const expected: Variant | undefined = fixture.variants.find(item => item.sku === variant.sku)
    assert.ok(expected)
    assert.equal(variant.stock, expected.stock)
    assert.equal(variant.price, fixture.price)
    assert.equal(variant.salePrice, fixture.salePrice)
  }
  assert.equal(product.cost, 0)
  assert.equal(JSON.stringify(product).includes('cost_minor'), false)
  const variant = { ...product.variants[0], price: 100.25, salePrice: 98.75 }
  const lines = cartItems({ ...seed, products: [{ ...product, variants: [variant] }],
    cart: [{ productId: product.id, variantId: variant.id, quantity: 1 }] })
  assert.equal(lines[0].price, 98.75)
  assert.equal(money(lines[0].price), '৳98.75')
})

test('rejects invalid identifiers and filters', async () => {
  for (const filters of [{ identifier: '' }, { category: "a' OR true" }, { collection: 'a'.repeat(121) }]) {
    await assert.rejects(listCatalogue(filters), { message: 'Invalid catalogue filters' })
  }
})

test('database failure is sanitized and never substitutes demo rows', async () => {
  const name = 'BENGALINA_RUNTIME_DATABASE_URL'
  const previous = process.env[name]
  process.env[name] = 'synthetic-invalid-connection'
  try {
    await assert.rejects(listCatalogue(), { message: 'Storefront catalogue unavailable' })
  } finally {
    if (previous === undefined) delete process.env[name]
    else process.env[name] = previous
  }
})

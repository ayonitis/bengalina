import { sql } from 'drizzle-orm'
import { bigint, boolean, check, foreignKey, index, integer, pgSchema, primaryKey, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

const db = pgSchema('bengalina')
const id = () => uuid('id').defaultRandom().primaryKey()
const slugPattern = '^[a-z0-9]+(-[a-z0-9]+)*$'
const minor = (name: string) => bigint(name, { mode: 'bigint' })

export const categories = db.table('categories', {
  id: id(),
  department: text('department').notNull(),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
}, (t) => [
  unique().on(t.department, t.slug),
  check('categories_department_check', sql`${t.department} in ('Men', 'Women', 'Accessories')`),
  check('categories_slug_check', sql`${t.slug} ~ ${sql.raw("'" + slugPattern + "'")}`),
  check('categories_name_check', sql`btrim(${t.name}) <> ''`),
])

export const products = db.table('products', {
  id: id(),
  slug: text('slug').notNull().unique(),
  categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'restrict' }),
  name: text('name').notNull(),
  description: text('description').notNull(),
  material: text('material').notNull(),
  fit: text('fit').notNull(),
  care: text('care').notNull(),
  published: boolean('published').notNull().default(false),
  version: integer('version').notNull().default(1),
}, (t) => [
  index('products_category_idx').on(t.categoryId),
  index('products_published_slug_idx').on(t.slug).where(sql`${t.published}`),
  check('products_slug_check', sql`${t.slug} ~ ${sql.raw("'" + slugPattern + "'")}`),
  check('products_name_check', sql`btrim(${t.name}) <> ''`),
  check('products_version_check', sql`${t.version} > 0`),
])

export const collections = db.table('collections', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
}, (t) => [
  check('collections_slug_check', sql`${t.slug} ~ ${sql.raw("'" + slugPattern + "'")}`),
  check('collections_name_check', sql`btrim(${t.name}) <> ''`),
])

export const productCollections = db.table('product_collections', {
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
  collectionId: uuid('collection_id').notNull().references(() => collections.id, { onDelete: 'restrict' }),
  rank: integer('rank').notNull().default(0),
}, (t) => [
  primaryKey({ columns: [t.productId, t.collectionId] }),
  index('product_collections_browse_idx').on(t.collectionId, t.rank, t.productId),
  check('product_collections_rank_check', sql`${t.rank} >= 0`),
])

export const variants = db.table('product_variants', {
  id: id(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
  sku: text('sku').notNull().unique(),
  color: text('color').notNull(),
  colorHex: text('color_hex').notNull(),
  size: text('size').notNull(),
  priceMinor: minor('price_minor').notNull(),
  costMinor: minor('cost_minor').notNull(),
  salePriceMinor: minor('sale_price_minor'),
  active: boolean('active').notNull().default(true),
}, (t) => [
  unique().on(t.id, t.productId),
  uniqueIndex('product_variant_combination_uq').on(t.productId, sql`lower(btrim(color))`, sql`lower(btrim(size))`),
  check('product_variants_sku_check', sql`${t.sku} = upper(btrim(${t.sku})) and ${t.sku} ~ '^[A-Z0-9][A-Z0-9 -]*$'`),
  check('product_variants_color_check', sql`btrim(${t.color}) <> ''`),
  check('product_variants_color_hex_check', sql`${t.colorHex} ~ '^#[0-9A-Fa-f]{6}$'`),
  check('product_variants_size_check', sql`btrim(${t.size}) <> ''`),
  check('product_variants_price_minor_check', sql`${t.priceMinor} >= 0`),
  check('product_variants_cost_minor_check', sql`${t.costMinor} >= 0`),
  check('product_variants_sale_price_minor_check', sql`${t.salePriceMinor} >= 0 and ${t.salePriceMinor} < ${t.priceMinor}`),
])

export const media = db.table('product_media', {
  id: id(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
  variantId: uuid('variant_id'),
  objectKey: text('object_key').notNull().unique(),
  altText: text('alt_text').notNull(),
  ordinal: integer('ordinal').notNull(),
  widthPx: integer('width_px'),
  heightPx: integer('height_px'),
}, (t) => [
  unique().on(t.productId, t.ordinal),
  foreignKey({ columns: [t.variantId, t.productId], foreignColumns: [variants.id, variants.productId] }).onDelete('restrict'),
  index('product_media_variant_idx').on(t.variantId, t.productId).where(sql`${t.variantId} is not null`),
  check('product_media_object_key_check', sql`${t.objectKey} ~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*[.](webp|avif|jpg|jpeg|png)$'`),
  check('product_media_alt_text_check', sql`btrim(${t.altText}) <> ''`),
  check('product_media_ordinal_check', sql`${t.ordinal} >= 0`),
  check('product_media_dimensions_check', sql`
    (${t.widthPx} is null and ${t.heightPx} is null) or
    (${t.widthPx} is not null and ${t.heightPx} is not null and ${t.widthPx} > 0 and ${t.heightPx} > 0)`),
])

export const balances = db.table('inventory_balances', {
  variantId: uuid('variant_id').primaryKey().references(() => variants.id, { onDelete: 'restrict' }),
  onHand: integer('on_hand').notNull().default(0),
  version: integer('version').notNull().default(0),
}, (t) => [
  check('inventory_balances_on_hand_check', sql`${t.onHand} >= 0`),
  check('inventory_balances_version_check', sql`${t.version} >= 0`),
])

export const movements = db.table('inventory_movements', {
  id: id(),
  operationKey: text('operation_key').notNull().unique(),
  variantId: uuid('variant_id').notNull().references(() => variants.id, { onDelete: 'restrict' }),
  delta: integer('delta').notNull(),
  actor: text('actor').notNull(),
  reason: text('reason').notNull(),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().default(sql`clock_timestamp()`),
}, (t) => [
  index('inventory_movement_history_idx').on(t.variantId, t.occurredAt, t.id),
  check('inventory_movements_operation_key_check', sql`btrim(${t.operationKey}) <> ''`),
  check('inventory_movements_delta_check', sql`${t.delta} <> 0`),
  check('inventory_movements_actor_check', sql`btrim(${t.actor}) <> ''`),
  check('inventory_movements_reason_check', sql`btrim(${t.reason}) <> ''`),
])

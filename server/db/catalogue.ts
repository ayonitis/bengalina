import { withDatabase } from './environment.ts'
import type { Product, Variant } from '../../lib/model.ts'

type Filters = { identifier?: string; category?: string; collection?: string }
type Row = Omit<Product, 'cost' | 'price' | 'salePrice' | 'image' | 'variants' | 'newArrival' | 'bestSeller'> & {
  catalogueId: string
  collections: NonNullable<Product['collections']>
  variants: (Variant & { regularMinor: string; saleMinor: string | null })[]
}

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
function taka(minor: string) {
  const amount = Number(minor)
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error('Invalid catalogue price')
  return amount / 100
}

export async function listCatalogue(filters: Filters = {}): Promise<Product[]> {
  const { identifier, category, collection } = filters
  if ((identifier !== undefined && (typeof identifier !== 'string' || identifier.length > 120
    || !(slug.test(identifier) || uuid.test(identifier))))
    || [category, collection].some(value => value !== undefined
      && (typeof value !== 'string' || value.length > 120 || !slug.test(value)))) {
    throw new Error('Invalid catalogue filters')
  }

  try {
    return await withDatabase('runtime', async client => {
      const { rows } = await client.query<Row>(`
        SELECT p.slug AS id, p.id AS "catalogueId", p.name, p.description, p.material, p.fit, p.care,
          p.published, c.department, c.name AS category,
          coalesce(v.items, '[]') AS variants, coalesce(m.items, '[]') AS images,
          coalesce(k.items, '[]') AS collections
        FROM bengalina.products p
        JOIN bengalina.categories c ON c.id = p.category_id
        LEFT JOIN LATERAL (
          SELECT jsonb_agg(jsonb_build_object(
            'id', v.id, 'sku', v.sku, 'color', v.color, 'colorHex', v.color_hex,
            'size', v.size, 'stock', coalesce(b.on_hand, 0),
            'regularMinor', v.price_minor::text, 'saleMinor', v.sale_price_minor::text
          ) ORDER BY v.sku) AS items
          FROM bengalina.product_variants v
          LEFT JOIN bengalina.inventory_balances b ON b.variant_id = v.id
          WHERE v.product_id = p.id AND v.active
        ) v ON true
        LEFT JOIN LATERAL (
          SELECT jsonb_agg('/' || m.object_key ORDER BY m.ordinal) AS items
          FROM bengalina.product_media m WHERE m.product_id = p.id
        ) m ON true
        LEFT JOIN LATERAL (
          SELECT jsonb_agg(jsonb_build_object('slug', a.slug, 'name', a.name) ORDER BY pc.rank, a.slug) AS items
          FROM bengalina.product_collections pc JOIN bengalina.collections a ON a.id = pc.collection_id
          WHERE pc.product_id = p.id
        ) k ON true
        WHERE p.published AND ($1::text IS NULL OR p.slug = $1 OR p.id = $4::uuid)
          AND ($2::text IS NULL OR c.slug = $2)
          AND ($3::text IS NULL OR EXISTS (
            SELECT FROM bengalina.product_collections pc JOIN bengalina.collections a ON a.id = pc.collection_id
            WHERE pc.product_id = p.id AND a.slug = $3
          ))
        ORDER BY p.slug
      `, [identifier ?? null, category ?? null, collection ?? null,
        identifier && uuid.test(identifier) ? identifier : null])
      return rows.map(row => {
        const variants = row.variants.map(({ regularMinor, saleMinor, ...variant }) => ({
          ...variant, price: taka(regularMinor), salePrice: saleMinor === null ? null : taka(saleMinor),
        }))
        const display = variants.reduce<(typeof variants)[number] | undefined>((best, candidate) =>
          !best || (candidate.salePrice ?? candidate.price) < (best.salePrice ?? best.price) ? candidate : best, undefined)
        return {
          ...row, variants, image: row.images[0] ?? '',
          price: display?.price ?? 0, salePrice: display?.salePrice ?? null, cost: 0,
          newArrival: row.collections.some(item => item.slug === 'new-arrivals'),
          bestSeller: row.collections.some(item => item.slug === 'best-sellers'),
        }
      })
    })
  } catch {
    throw new Error('Storefront catalogue unavailable')
  }
}

export async function findCatalogueProduct(identifier: string) {
  return (await listCatalogue({ identifier }))[0] ?? null
}

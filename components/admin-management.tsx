'use client'

import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { useDemo } from '../lib/demo'
import {
  lowStockThreshold,
  money,
  price,
  type Coupon,
  type Department,
  type Product,
  type Variant,
} from '../lib/model'

const departments: Department[] = ['Men', 'Women', 'Accessories']
const field = (data: FormData, name: string) =>
  String(data.get(name) ?? '').trim()
const newVariant = (): Variant => ({
  id: crypto.randomUUID(),
  sku: '',
  color: '',
  colorHex: '#252522',
  size: '',
  stock: 0,
})

async function previewImage(file: File) {
  if (
    !/^image\/(jpeg|png|webp|avif)$/.test(file.type) ||
    file.size > 8 * 1024 * 1024
  ) {
    throw new Error('Choose a JPEG, PNG, WebP or AVIF image under 8 MB.')
  }
  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image preview is unavailable.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.78)
  } finally {
    image.close()
  }
}

function ProductEditor({
  product,
  onFinish,
}: {
  product?: Product
  onFinish: (message?: string) => void
}) {
  const { state, update } = useDemo()
  const [department, setDepartment] = useState<Department>(
    product?.department ?? 'Men',
  )
  const [variants, setVariants] = useState<Variant[]>(
    () => product?.variants ?? [newVariant()],
  )
  const [images, setImages] = useState(product?.images ?? [])
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)

  function changeVariant(id: string, patch: Partial<Variant>) {
    setVariants((rows) =>
      rows.map((variant) =>
        variant.id === id ? { ...variant, ...patch } : variant,
      ),
    )
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return
    if (images.length + files.length > 4) {
      setError('Use up to four product images.')
      return
    }
    setError('')
    setUploading(true)
    try {
      const previews = await Promise.all(Array.from(files, previewImage))
      setImages((current) => [...current, ...previews])
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'The image could not be opened.',
      )
    } finally {
      setUploading(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const sellingPrice = Number(field(data, 'price'))
    const salePrice = field(data, 'sale') ? Number(field(data, 'sale')) : null
    const name = field(data, 'name')
    const category = field(data, 'category')
    if (
      !name ||
      !field(data, 'description') ||
      !state.categories[department].includes(category)
    ) {
      setError('Enter a title and description, and select a category.')
      return
    }
    if (salePrice !== null && salePrice >= sellingPrice) {
      setError('Sale price must be below the selling price.')
      return
    }
    const normalized = variants.map((variant) => ({
      ...variant,
      sku: variant.sku.trim().toUpperCase(),
      color: variant.color.trim(),
      size: variant.size.trim(),
    }))
    const usedSkus = new Set(
      state.products
        .filter((item) => item.id !== product?.id)
        .flatMap((item) =>
          item.variants.map((variant) => variant.sku.toUpperCase()),
        ),
    )
    const combinations = new Set<string>()
    for (const variant of normalized) {
      const combination = JSON.stringify([
        variant.color.toLowerCase(),
        variant.size.toLowerCase(),
      ])
      if (
        !variant.sku ||
        !variant.color ||
        !variant.size ||
        usedSkus.has(variant.sku) ||
        combinations.has(combination) ||
        !Number.isSafeInteger(variant.stock) ||
        variant.stock < 0
      ) {
        setError(
          'Each variant needs a unique SKU and color–size pair, plus a valid stock count.',
        )
        return
      }
      usedSkus.add(variant.sku)
      combinations.add(combination)
    }
    const published = data.has('published')
    if (published && !images.length) {
      setError(
        'Add a product image before publishing. Drafts can be saved without one.',
      )
      return
    }
    const saved: Product = {
      id: product?.id ?? crypto.randomUUID(),
      name,
      department,
      category,
      description: field(data, 'description'),
      material: field(data, 'material'),
      fit: field(data, 'fit'),
      care: field(data, 'care'),
      price: sellingPrice,
      cost: Number(field(data, 'cost')),
      salePrice,
      image: images[0] ?? '',
      images,
      variants: normalized,
      newArrival: data.has('newArrival'),
      bestSeller: data.has('bestSeller'),
      published,
    }
    update((current) => ({
      ...current,
      products: product
        ? current.products.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current.products],
      cart: current.cart.filter(
        (line) =>
          line.productId !== saved.id ||
          (published &&
            saved.variants.some((variant) => variant.id === line.variantId)),
      ),
    }))
    onFinish(product ? 'Product updated.' : 'Product added.')
  }

  return (
    <section className="a-panel">
      <h2>{product ? 'Edit product' : 'Add product'}</h2>
      <form className="a-form" onSubmit={save}>
        <div className="a-fields">
          <label>
            Product title
            <input
              name="name"
              defaultValue={product?.name}
              required
              maxLength={120}
            />
          </label>
          <label>
            Department
            <select
              value={department}
              onChange={(event) =>
                setDepartment(event.target.value as Department)
              }
            >
              {departments.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select
              key={department}
              name="category"
              defaultValue={
                department === product?.department ? product.category : ''
              }
              required
            >
              <option value="" disabled>
                Choose a category
              </option>
              {state.categories[department].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Selling price (৳)
            <input
              name="price"
              type="number"
              required
              min={1}
              step={1}
              defaultValue={product?.price}
            />
          </label>
          <label>
            Cost price (৳)
            <input
              name="cost"
              type="number"
              required
              min={0}
              step={1}
              defaultValue={product?.cost}
            />
          </label>
          <label>
            Sale price (৳)
            <input
              name="sale"
              type="number"
              min={1}
              step={1}
              defaultValue={product?.salePrice ?? ''}
            />
          </label>
          <label>
            Fabric or material
            <input name="material" defaultValue={product?.material} />
          </label>
          <label>
            Fit
            <input name="fit" defaultValue={product?.fit} />
          </label>
        </div>
        <label>
          Description
          <textarea
            name="description"
            rows={3}
            defaultValue={product?.description}
            required
          />
        </label>
        <label>
          Care instructions
          <textarea name="care" rows={2} defaultValue={product?.care} />
        </label>
        <div className="a-actions">
          <label>
            <input
              type="checkbox"
              name="newArrival"
              defaultChecked={product?.newArrival}
            />{' '}
            New arrival
          </label>
          <label>
            <input
              type="checkbox"
              name="bestSeller"
              defaultChecked={product?.bestSeller}
            />{' '}
            Best seller
          </label>
          <label>
            <input
              type="checkbox"
              name="published"
              defaultChecked={product?.published}
            />{' '}
            Published
          </label>
        </div>
        <div>
          <h3>Product images</h3>
          <label>
            Choose image files
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={uploading}
              onChange={(event) => {
                void upload(event.currentTarget.files)
                event.currentTarget.value = ''
              }}
            />
          </label>
          <div className="a-actions">
            {images.map((image, index) => (
              <figure key={index}>
                <img
                  src={image}
                  alt={
                    index === 0
                      ? 'Primary product preview'
                      : `Product preview ${index + 1}`
                  }
                  width={90}
                  height={100}
                  style={{ objectFit: 'cover' }}
                />
                <button
                  className="a-secondary"
                  type="button"
                  aria-label={`Remove image ${index + 1}`}
                  onClick={() =>
                    setImages((current) =>
                      current.filter((_, i) => i !== index),
                    )
                  }
                >
                  Remove
                </button>
              </figure>
            ))}
          </div>
        </div>
        <div>
          <h3>Variants and stock</h3>
          {variants.map((variant, index) => (
            <fieldset key={variant.id} className="a-fields">
              <legend>Variant {index + 1}</legend>
              <label>
                SKU
                <input
                  required
                  value={variant.sku}
                  onChange={(event) =>
                    changeVariant(variant.id, { sku: event.target.value })
                  }
                />
              </label>
              <label>
                Color name
                <input
                  required
                  value={variant.color}
                  onChange={(event) =>
                    changeVariant(variant.id, { color: event.target.value })
                  }
                />
              </label>
              <label>
                Color swatch
                <input
                  type="color"
                  value={variant.colorHex}
                  onChange={(event) =>
                    changeVariant(variant.id, { colorHex: event.target.value })
                  }
                />
              </label>
              <label>
                Size
                <input
                  required
                  placeholder="M or One size"
                  value={variant.size}
                  onChange={(event) =>
                    changeVariant(variant.id, { size: event.target.value })
                  }
                />
              </label>
              <label>
                Stock
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={Number.isNaN(variant.stock) ? '' : variant.stock}
                  onChange={(event) =>
                    changeVariant(variant.id, {
                      stock: event.currentTarget.valueAsNumber,
                    })
                  }
                />
              </label>
              <button
                className="a-secondary"
                type="button"
                disabled={variants.length === 1}
                aria-label={`Remove variant ${index + 1}`}
                onClick={() =>
                  setVariants((current) =>
                    current.filter((item) => item.id !== variant.id),
                  )
                }
              >
                Remove variant
              </button>
            </fieldset>
          ))}
          <button
            className="a-secondary"
            type="button"
            onClick={() => setVariants((current) => [...current, newVariant()])}
          >
            Add variant
          </button>
        </div>
        {error && (
          <p role="alert" className="a-feedback">
            {error}
          </p>
        )}
        <div className="a-actions">
          <button className="a-button" disabled={uploading}>
            {uploading ? 'Preparing images…' : 'Save product'}
          </button>
          <button
            className="a-secondary"
            type="button"
            onClick={() => onFinish()}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  )
}

export function AdminProducts() {
  const { state, update } = useDemo()
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const [visibility, setVisibility] = useState('')
  const [selected, setSelected] = useState<Product | 'new' | null>(null)
  const [notice, setNotice] = useState('')
  const filtered = state.products.filter(
    (product) =>
      (!department || product.department === department) &&
      (!visibility || product.published === (visibility === 'published')) &&
      [
        product.name,
        product.category,
        ...product.variants.map((item) => item.sku),
      ].some((value) =>
        value.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  )
  function remove(product: Product) {
    if (
      !window.confirm(
        `Delete ${product.name}? Existing orders will keep their item details.`,
      )
    )
      return
    update((current) => ({
      ...current,
      products: current.products.filter((item) => item.id !== product.id),
      wishlist: current.wishlist.filter((id) => id !== product.id),
      cart: current.cart.filter((line) => line.productId !== product.id),
    }))
    setNotice('Product deleted.')
  }
  if (selected)
    return (
      <ProductEditor
        key={selected === 'new' ? 'new' : selected.id}
        product={selected === 'new' ? undefined : selected}
        onFinish={(message) => {
          setSelected(null)
          setNotice(message ?? '')
        }}
      />
    )
  return (
    <section className="a-panel">
      <div className="a-actions a-tool">
        <label>
          Search products
          <input
            type="search"
            placeholder="Name, category or SKU"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Department
          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Visibility
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
          >
            <option value="">All products</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </label>
        <button className="a-button" onClick={() => setSelected('new')}>
          <Plus size={16} aria-hidden="true" /> Add product
        </button>
      </div>
      {notice && (
        <p className="a-feedback" role="status">
          {notice}
        </p>
      )}
      {filtered.length ? (
        <>
          <p className="a-scroll-hint a-product-scroll">
            Scroll horizontally for stock and publishing details.
          </p>
          <div
            className="a-table"
            tabIndex={0}
            role="region"
            aria-label="Products table"
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Department</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Visibility</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <th scope="row" aria-label={product.name}>
                      {product.name}
                      <br />
                      <small>{product.category}</small>
                      <button
                        className="a-link a-product-edit"
                        onClick={() => setSelected(product)}
                        aria-label={`Edit ${product.name}`}
                      >
                        Edit
                      </button>
                    </th>
                    <td>{product.department}</td>
                    <td>{money(price(product))}</td>
                    <td>
                      {product.variants.reduce(
                        (total, variant) => total + variant.stock,
                        0,
                      )}
                    </td>
                    <td>{product.published ? 'Published' : 'Draft'}</td>
                    <td>
                      <div className="a-actions">
                        <button
                          className="a-secondary"
                          onClick={() => remove(product)}
                          aria-label={`Delete ${product.name}`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p>No products match these filters.</p>
      )}
    </section>
  )
}

export function AdminInventory() {
  const { state, update } = useDemo()
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [notice, setNotice] = useState('')
  const rows = state.products
    .filter((product) => !department || product.department === department)
    .flatMap((product) =>
      product.variants
        .filter(
          (variant) =>
            [product.name, variant.sku, variant.color, variant.size].some(
              (value) =>
                value.toLowerCase().includes(query.trim().toLowerCase()),
            ) &&
            (stockFilter === '' ||
              (stockFilter === 'low'
                ? variant.stock > 0 && variant.stock <= lowStockThreshold
                : variant.stock === 0)),
        )
        .map((variant) => ({ product, variant })),
    )

  function saveStock(
    event: FormEvent<HTMLFormElement>,
    product: Product,
    variant: Variant,
  ) {
    event.preventDefault()
    const stockField = field(new FormData(event.currentTarget), 'stock')
    const stock = Number(stockField)
    if (!stockField || !Number.isSafeInteger(stock) || stock < 0) return
    update((current) => ({
      ...current,
      products: current.products.map((item) =>
        item.id !== product.id
          ? item
          : {
              ...item,
              variants: item.variants.map((row) =>
                row.id === variant.id ? { ...row, stock } : row,
              ),
            },
      ),
    }))
    setNotice(`${variant.sku} stock updated to ${stock}.`)
  }

  return (
    <section className="a-panel">
      <div className="a-actions a-tool">
        <label>
          Search inventory
          <input
            type="search"
            placeholder="Product, SKU, color or size"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Department
          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Availability
          <select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
          >
            <option value="">All availability</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
        </label>
      </div>
      {notice && (
        <p className="a-feedback" role="status">
          {notice}
        </p>
      )}
      {rows.length ? (
        <div
          className="a-table"
          tabIndex={0}
          role="region"
          aria-label="Variant inventory"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">SKU</th>
                <th scope="col">Color / size</th>
                <th scope="col">Available</th>
                <th scope="col">Adjustment</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ product, variant }) => (
                <tr key={`${product.id}-${variant.id}`}>
                  <th scope="row">{product.name}</th>
                  <td>{variant.sku}</td>
                  <td>
                    {variant.color} / {variant.size}
                  </td>
                  <td>
                    {variant.stock}
                    {variant.stock === 0
                      ? ' · Out of stock'
                      : variant.stock <= lowStockThreshold
                        ? ' · Low stock'
                        : ''}
                  </td>
                  <td>
                    <form
                      className="a-actions"
                      onSubmit={(event) => saveStock(event, product, variant)}
                    >
                      <input
                        key={variant.stock}
                        type="number"
                        name="stock"
                        min={0}
                        step={1}
                        required
                        defaultValue={variant.stock}
                        aria-label={`Stock for ${variant.sku}`}
                        style={{ width: '6rem' }}
                      />
                      <button
                        className="a-secondary"
                        aria-label={`Save stock for ${variant.sku}`}
                      >
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No variants match these filters.</p>
      )}
    </section>
  )
}

export function AdminCategories() {
  const { state, update } = useDemo()
  const [department, setDepartment] = useState<Department>('Men')
  const [editing, setEditing] = useState('')
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const category = name.trim()
    if (
      !category ||
      state.categories[department].some(
        (item) =>
          item !== editing && item.toLowerCase() === category.toLowerCase(),
      )
    ) {
      setError('Enter a unique category name for this department.')
      return
    }
    update((current) => ({
      ...current,
      categories: {
        ...current.categories,
        [department]: editing
          ? current.categories[department].map((item) =>
              item === editing ? category : item,
            )
          : [...current.categories[department], category],
      },
      products: editing
        ? current.products.map((item) =>
            item.department === department && item.category === editing
              ? { ...item, category }
              : item,
          )
        : current.products,
    }))
    setNotice(editing ? 'Category renamed.' : 'Category added.')
    setEditing('')
    setName('')
    setError('')
  }

  function remove(category: string) {
    if (
      state.products.some(
        (item) => item.department === department && item.category === category,
      )
    ) {
      setError(
        'Move assigned products to another category before deleting this one.',
      )
      return
    }
    if (!window.confirm(`Delete ${category} from ${department}?`)) return
    update((current) => ({
      ...current,
      categories: {
        ...current.categories,
        [department]: current.categories[department].filter(
          (item) => item !== category,
        ),
      },
    }))
    if (editing === category) {
      setEditing('')
      setName('')
    }
    setError('')
    setNotice('Category deleted.')
  }

  return (
    <section className="a-panel">
      <form className="a-form" onSubmit={save}>
        <div className="a-fields">
          <label>
            Department
            <select
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value as Department)
                setEditing('')
                setName('')
                setError('')
                setNotice('')
              }}
            >
              {departments.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Category name
            <input
              required
              maxLength={75}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        </div>
        <div className="a-actions">
          <button className="a-button">
            {editing ? 'Save category' : 'Add category'}
          </button>
          {editing && (
            <button
              className="a-secondary"
              type="button"
              onClick={() => {
                setEditing('')
                setName('')
                setError('')
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
      {error && (
        <p className="a-feedback" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="a-feedback" role="status">
          {notice}
        </p>
      )}
      {state.categories[department].length ? (
        <div
          className="a-table"
          tabIndex={0}
          role="region"
          aria-label="Categories table"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Products</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.categories[department].map((category) => (
                <tr key={category}>
                  <th scope="row">{category}</th>
                  <td>
                    {
                      state.products.filter(
                        (item) =>
                          item.department === department &&
                          item.category === category,
                      ).length
                    }
                  </td>
                  <td>
                    <div className="a-actions">
                      <button
                        className="a-secondary"
                        aria-label={`Rename ${category}`}
                        onClick={() => {
                          setEditing(category)
                          setName(category)
                          setError('')
                          setNotice('')
                        }}
                      >
                        Rename
                      </button>
                      <button
                        className="a-secondary"
                        aria-label={`Delete ${category}`}
                        onClick={() => remove(category)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No categories in this department.</p>
      )}
    </section>
  )
}

function CouponEditor({
  coupon,
  finish,
}: {
  coupon?: Coupon
  finish: (message?: string) => void
}) {
  const { state, update } = useDemo()
  const [kind, setKind] = useState<Coupon['kind']>(coupon?.kind ?? 'percent')
  const [error, setError] = useState('')
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const code = coupon?.code ?? field(data, 'code').toUpperCase()
    if (
      !/^[A-Z0-9_-]{3,24}$/.test(code) ||
      (!coupon && state.coupons.some((item) => item.code === code))
    ) {
      setError(
        'Choose a unique code with 3–24 letters, numbers, dashes, or underscores.',
      )
      return
    }
    const saved: Coupon = {
      code,
      kind,
      value: kind === 'shipping' ? 0 : Number(field(data, 'value')),
      minimum: Number(field(data, 'minimum')),
      expiresAt: field(data, 'expiresAt'),
      usageLimit: Number(field(data, 'usageLimit')),
      firstOrderOnly: data.has('firstOrderOnly'),
      active: data.has('active'),
    }
    update((current) => ({
      ...current,
      coupons: coupon
        ? current.coupons.map((item) => (item.code === code ? saved : item))
        : [...current.coupons, saved],
    }))
    finish(coupon ? 'Coupon updated.' : 'Coupon created.')
  }
  return (
    <section className="a-panel">
      <h2>{coupon ? 'Edit coupon' : 'Create coupon'}</h2>
      <form className="a-form" onSubmit={save}>
        <div className="a-fields">
          <label>
            Code
            <input
              name="code"
              required
              readOnly={Boolean(coupon)}
              defaultValue={coupon?.code}
              maxLength={24}
            />
          </label>
          <label>
            Discount type
            <select
              value={kind}
              onChange={(event) =>
                setKind(event.target.value as Coupon['kind'])
              }
            >
              <option value="percent">Percentage</option>
              <option value="fixed">Fixed amount</option>
              <option value="shipping">Free delivery</option>
            </select>
          </label>
          {kind !== 'shipping' && (
            <label>
              {kind === 'percent' ? 'Discount (%)' : 'Discount (৳)'}
              <input
                key={kind}
                name="value"
                type="number"
                min={1}
                max={kind === 'percent' ? 100 : undefined}
                step={1}
                required
                defaultValue={coupon?.kind === kind ? coupon.value : undefined}
              />
            </label>
          )}
          <label>
            Minimum order value (৳)
            <input
              type="number"
              name="minimum"
              min={0}
              step={1}
              required
              defaultValue={coupon?.minimum ?? 0}
            />
          </label>
          <label>
            Expiration date
            <input
              type="date"
              name="expiresAt"
              defaultValue={coupon?.expiresAt}
            />
          </label>
          <label>
            Usage limit (0 for unlimited)
            <input
              type="number"
              name="usageLimit"
              min={0}
              step={1}
              required
              defaultValue={coupon?.usageLimit ?? 0}
            />
          </label>
        </div>
        <div className="a-actions">
          <label>
            <input
              type="checkbox"
              name="firstOrderOnly"
              defaultChecked={coupon?.firstOrderOnly}
            />{' '}
            First order only
          </label>
          <label>
            <input
              type="checkbox"
              name="active"
              defaultChecked={coupon?.active ?? true}
            />{' '}
            Active
          </label>
        </div>
        {error && (
          <p role="alert" className="a-feedback">
            {error}
          </p>
        )}
        <div className="a-actions">
          <button className="a-button">Save coupon</button>
          <button
            type="button"
            className="a-secondary"
            onClick={() => finish()}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  )
}

export function AdminCoupons() {
  const { state } = useDemo()
  const [selected, setSelected] = useState<Coupon | 'new' | null>(null)
  const [notice, setNotice] = useState('')
  const [openedAt] = useState(() => Date.now())
  if (selected)
    return (
      <CouponEditor
        key={selected === 'new' ? 'new' : selected.code}
        coupon={selected === 'new' ? undefined : selected}
        finish={(message) => {
          setSelected(null)
          setNotice(message ?? '')
        }}
      />
    )
  return (
    <section className="a-panel">
      <div className="a-actions a-tool">
        <button className="a-button" onClick={() => setSelected('new')}>
          <Plus size={16} aria-hidden="true" /> Create coupon
        </button>
      </div>
      {notice && (
        <p className="a-feedback" role="status">
          {notice}
        </p>
      )}
      {state.coupons.length ? (
        <div
          className="a-table"
          tabIndex={0}
          role="region"
          aria-label="Coupons table"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Discount</th>
                <th scope="col">Minimum</th>
                <th scope="col">Expires</th>
                <th scope="col">Uses</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.coupons.map((coupon) => (
                <tr key={coupon.code}>
                  <th scope="row">
                    {coupon.code}
                    {coupon.firstOrderOnly && (
                      <>
                        <br />
                        <small>First order only</small>
                      </>
                    )}
                  </th>
                  <td>
                    {coupon.kind === 'percent'
                      ? `${coupon.value}%`
                      : coupon.kind === 'fixed'
                        ? money(coupon.value)
                        : 'Free delivery'}
                  </td>
                  <td>{money(coupon.minimum)}</td>
                  <td>{coupon.expiresAt || 'No expiry'}</td>
                  <td>
                    {
                      state.orders.filter(
                        (order) =>
                          order.coupon === coupon.code &&
                          order.status !== 'Cancelled',
                      ).length
                    }{' '}
                    / {coupon.usageLimit || 'Unlimited'}
                  </td>
                  <td>
                    {!coupon.active
                      ? 'Inactive'
                      : coupon.expiresAt &&
                          openedAt >
                            Date.parse(coupon.expiresAt + 'T23:59:59+06:00')
                        ? 'Expired'
                        : 'Active'}
                  </td>
                  <td>
                    <button
                      className="a-secondary"
                      aria-label={`Edit ${coupon.code}`}
                      onClick={() => setSelected(coupon)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No coupons yet.</p>
      )}
    </section>
  )
}

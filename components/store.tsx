'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'
import {
  type FormEvent,
  type ReactNode,
  Suspense,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useDemo } from '../lib/demo'
import { districtMap, type GuestReceipt } from '../lib/guest-order'
import {
  type Customer,
  type Delivery,
  type Department,
  type Method,
  type Order,
  type Product,
  cartItems,
  couponQuote,
  deliveryFee,
  isBannerLive,
  money,
  normalizePhone,
  price,
} from '../lib/model'

const nav = [
  ['Home', '/'],
  ['Men', '/shop/men'],
  ['Women', '/shop/women'],
  ['Accessories', '/shop/accessories'],
  ['New Arrivals', '/shop/new-arrivals'],
  ['Best Sellers', '/shop/best-sellers'],
  ['Sale', '/shop/sale'],
]
const policy = [
  ['Delivery & returns', 'delivery'],
  ['Privacy', 'privacy'],
  ['Terms', 'terms'],
  ['Contact', 'contact'],
]
const featured = [
  ['Men’s shirts', '/shop/men?category=Casual%20shirts'],
  ['Women’s dresses', '/shop/women?category=Dresses'],
  ['Denim', '/shop/all?category=Jeans'],
  ['Accessories', '/shop/accessories'],
]
const campaignFallback = [
  {
    id: 'day',
    title: 'The easy edit.',
    copy: 'Soft layers and clean lines for wherever the day takes you.',
    image: '/images/campaign.webp',
    cta: 'Explore new arrivals',
    href: '/shop/new-arrivals',
  },
  {
    id: 'weekend',
    title: 'A slower weekend.',
    copy: 'Considered essentials for your time off the clock.',
    image: '/images/women.webp',
    cta: 'Shop best sellers',
    href: '/shop/best-sellers',
  },
]

function Picture({
  src,
  alt = '',
  eager = false,
}: {
  src: string
  alt?: string
  eager?: boolean
}) {
  // Product image previews can be local data URLs supplied by the demo admin.
  return (
    <img
      src={src || '/images/men.webp'}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}

function Action({
  children,
  href,
  light = false,
}: {
  children: ReactNode
  href: string
  light?: boolean
}) {
  return (
    <Link className={light ? 'button light' : 'button'} href={href}>
      {children}
      <ArrowRight aria-hidden="true" />
    </Link>
  )
}

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    node.showModal()
    node.querySelector<HTMLElement>('[data-dialog-focus]')?.focus()
    return () => {
      node.close()
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="store-dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="dialog-content">
        <div className="dialog-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function Header() {
  const { state } = useDemo()
  const router = useRouter()
  const [dialog, setDialog] = useState<'menu' | 'search' | 'account' | null>(
    null,
  )
  const [query, setQuery] = useState('')
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0)
  const suggestions = query.trim()
    ? state.products
        .filter((product) => product.published && matches(product, query))
        .slice(0, 5)
    : []
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setDialog(null)
    router.push('/shop/all?q=' + encodeURIComponent(query.trim()))
  }
  return (
    <header className="store-header">
      {state.announcement && (
        <p className="announcement">{state.announcement}</p>
      )}
      <div className="store-nav">
        <button
          className="icon-button mobile-menu"
          type="button"
          aria-label="Open navigation"
          onClick={() => setDialog('menu')}
        >
          <Menu aria-hidden="true" />
        </button>
        <nav aria-label="Main navigation">
          {nav.map(([name, href]) => (
            <Link key={href} href={href}>
              {name}
            </Link>
          ))}
        </nav>
        <Link href="/" className="wordmark" aria-label="Bengalina home">
          Bengalina
        </Link>
        <div className="store-actions">
          <button
            className="icon-button"
            type="button"
            aria-label="Search products"
            onClick={() => setDialog('search')}
          >
            <Search aria-hidden="true" />
          </button>
          <button
            className="icon-button account-icon"
            type="button"
            aria-label="Account and order lookup"
            onClick={() => setDialog('account')}
          >
            <UserRound aria-hidden="true" />
          </button>
          <Link className="icon-button" href="/wishlist" aria-label="Wishlist">
            <Heart aria-hidden="true" />
          </Link>
          <Link
            className="icon-button"
            href="/cart"
            aria-label={
              'Shopping bag, ' + count + (count === 1 ? ' item' : ' items')
            }
          >
            <ShoppingBag aria-hidden="true" />
            {count > 0 && <span className="cart-count">{count}</span>}
          </Link>
        </div>
      </div>
      {dialog === 'menu' && (
        <Dialog title="Menu" onClose={() => setDialog(null)}>
          <nav className="mobile-nav-list" aria-label="Mobile navigation">
            {nav.map(([name, href]) => (
              <Link key={href} href={href} onClick={() => setDialog(null)}>
                {name}
              </Link>
            ))}
            <Link href="/track" onClick={() => setDialog(null)}>
              Account & order lookup
            </Link>
          </nav>
        </Dialog>
      )}
      {dialog === 'search' && (
        <Dialog title="Search Bengalina" onClose={() => setDialog(null)}>
          <form className="store-form" onSubmit={search}>
            <label className="stack">
              Search products
              <input
                data-dialog-focus
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try linen or denim"
              />
            </label>
            <button className="button">
              View results
              <ArrowRight aria-hidden="true" />
            </button>
          </form>
          {suggestions.length > 0 && (
            <div className="search-suggestions">
              {suggestions.map((product) => (
                <Link
                  key={product.id}
                  href={'/product/' + product.id}
                  onClick={() => setDialog(null)}
                >
                  {product.name}
                </Link>
              ))}
            </div>
          )}
        </Dialog>
      )}
      {dialog === 'account' && (
        <Dialog title="Your account" onClose={() => setDialog(null)}>
          <div className="info-copy">
            <p>
              Use your demo order reference and phone number to find an order.
            </p>
            <Link
              className="button"
              href="/track"
              onClick={() => setDialog(null)}
            >
              Look up an order
            </Link>
          </div>
        </Dialog>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="store-footer">
      <div className="store-frame">
        <div className="footer-grid">
          <section>
            <Link className="wordmark footer-mark" href="/">
              Bengalina
            </Link>
            <p>Everyday, Elevated.</p>
            <p>Made for life in Bangladesh.</p>
          </section>
          <section>
            <h2>Shop</h2>
            {nav.slice(1).map(([name, href]) => (
              <Link key={href} href={href}>
                {name}
              </Link>
            ))}
          </section>
          <section>
            <h2>Help</h2>
            <Link href="/track">Track an order</Link>
            {policy.map(([name, slug]) => (
              <Link key={slug} href={'/info/' + slug}>
                {name}
              </Link>
            ))}
          </section>
          <section>
            <h2>Studio</h2>
            <p>Dhaka, Bangladesh</p>
            <p>hello@bengalina.example</p>
            <Link href="/admin">Demo admin</Link>
          </section>
        </div>
        <p className="footer-note">
          © {new Date().getFullYear()} Bengalina · Ecommerce prototype
        </p>
      </div>
    </footer>
  )
}

function PromoPopup() {
  const { state } = useDemo()
  const { popup } = state
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!popup.active || !popup.code) return
    const key = 'bengalina-popup-dismissed'
    let lastShown = 0
    try {
      lastShown = Number(window.localStorage.getItem(key)) || 0
    } catch {}
    if (Date.now() - lastShown < 7 * 24 * 60 * 60 * 1000) return
    const timer = window.setTimeout(
      () => {
        if (document.querySelector('dialog[open]')) return
        setOpen(true)
        try {
          window.localStorage.setItem(key, String(Date.now()))
        } catch {}
      },
      Math.max(0, popup.delay),
    )
    return () => window.clearTimeout(timer)
  }, [popup])
  if (!open || !popup.active) return null
  return (
    <Dialog title={popup.title} onClose={() => setOpen(false)}>
      <p>{popup.copy}</p>
      <div className="code-display">
        <strong>{popup.code}</strong>
        <button
          className="text-link"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(popup.code)
              setCopied(true)
            } catch {
              setCopied(false)
            }
          }}
        >
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </div>
    </Dialog>
  )
}

function Price({ product }: { product: Product }) {
  if (product.catalogueId && !product.variants.length) return <p className="price">Unavailable</p>
  const current = price(product)
  return (
    <p className="price">
      <strong>{money(current)}</strong>
      {current < product.price && (
        <>
          <del>{money(product.price)}</del>
          <small>
            {Math.round(((product.price - current) / product.price) * 100)}% off
          </small>
        </>
      )}
    </p>
  )
}

function ProductCard({ product }: { product: Product }) {
  const { state, toggleWishlist } = useDemo()
  const [quick, setQuick] = useState(false)
  const wishlisted = state.wishlist.includes(product.id)
  const badge =
    price(product) < product.price
      ? 'Sale'
      : product.newArrival
        ? 'New arrival'
        : product.bestSeller
          ? 'Best seller'
          : ''
  const colors = colorOptions(product)
  return (
    <article className="product-card">
      <Link href={'/product/' + product.id} className="product-media">
        <Picture src={product.image} alt={product.name} />
        {badge && <span className="product-badge">{badge}</span>}
      </Link>
      <button
        className="icon-button wishlist-icon"
        aria-label={
          wishlisted
            ? 'Remove ' + product.name + ' from wishlist'
            : 'Save ' + product.name + ' to wishlist'
        }
        aria-pressed={wishlisted}
        onClick={() => toggleWishlist(product.id)}
      >
        <Heart aria-hidden="true" />
      </button>
      <h3>
        <Link href={'/product/' + product.id}>{product.name}</Link>
      </h3>
      <Price product={product} />
      <div
        className="swatches"
        aria-label={'Colors: ' + colors.map(([name]) => name).join(', ')}
      >
        {colors.map(([name, hex]) => (
          <span
            className="swatch-dot"
            title={name}
            key={name}
            style={{ background: hex }}
          />
        ))}
      </div>
      <button
        className="button secondary quick-add"
        type="button"
        onClick={() => setQuick(true)}
      >
        Quick add<span className="sr-only"> {product.name}</span>
      </button>
      {quick && (
        <Dialog title={product.name} onClose={() => setQuick(false)}>
          <ProductOptions product={product} />
        </Dialog>
      )}
    </article>
  )
}

function Products({ records }: { records: Product[] }) {
  return (
    <div className="product-grid">
      {records.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}

function Edit({
  title,
  eyebrow,
  href,
  records,
}: {
  title: string
  eyebrow: string
  href: string
  records: Product[]
}) {
  if (!records.length) return null
  return (
    <section className="store-section store-frame">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <Link className="text-link" href={href}>
          Shop all <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <Products records={records.slice(0, 4)} />
    </section>
  )
}

function Home() {
  const { state } = useDemo()
  const [activeSlide, setActiveSlide] = useState(0)
  const [subscribed, setSubscribed] = useState(false)
  const eligible = state.banners.filter(isBannerLive)
  const hero = eligible.find((banner) => banner.id === 'hero')
  const campaigns = eligible.filter((banner) => banner.id !== 'hero')
  const slides = campaigns.length
    ? campaigns
    : state.banners.length
      ? []
      : campaignFallback
  const slide = slides[activeSlide % slides.length]
  const products = state.products.filter((product) => product.published)
  return (
    <>
      <section className="store-hero" aria-label="Bengalina collection">
        <Picture src={hero?.image || '/images/hero.webp'} eager />
        <div className="store-frame">
          <div className="hero-text">
            <p className="eyebrow">The everyday collection</p>
            <h1>
              {hero && hero.title !== 'Everyday, Elevated.' ? (
                hero.title
              ) : (
                <>
                  Everyday, <br />
                  <em>Elevated.</em>
                </>
              )}
            </h1>
            <p className="hero-description">
              {hero?.copy ||
                'Quietly considered essentials for the way you live and dress.'}
            </p>
            <Action href={hero?.href || '/shop/new-arrivals'} light>
              {hero?.cta || 'Explore the collection'}
            </Action>
          </div>
        </div>
      </section>
      <section className="store-section store-frame home-collections">
        <div className="section-heading">
          <h2>Shop the collection</h2>
        </div>
        <div className="collection-grid">
          {[
            ['Men', 'men'],
            ['Women', 'women'],
          ].map(([name, slug]) => (
            <Link key={slug} className="collection-tile" href={'/shop/' + slug}>
              <Picture src={'/images/' + slug + '.webp'} />
              <span>
                <span className="display">{name}</span>
                <span className="text-link">
                  Shop {name}
                  <ArrowRight aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="store-section store-frame">
        <div className="section-heading">
          <h2>Find your essentials</h2>
        </div>
        <div className="category-list">
          {featured.map(([name, href]) => (
            <Link key={name} href={href}>
              {name}
              <ArrowDownRight size={17} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      {slide && (
        <section
          className="store-section store-frame"
          aria-label="Campaign slideshow"
        >
          <div className="editorial-campaign">
            <Picture src={slide.image} />
            <div className="store-frame campaign-copy" aria-live="polite">
              <p className="eyebrow">The campaign</p>
              <h2 className="display">{slide.title}</h2>
              <p>{slide.copy}</p>
              <Action href={slide.href} light>
                {slide.cta}
              </Action>
            </div>
          </div>
          {slides.length > 1 && (
            <div className="slide-controls">
              <button
                className="icon-button"
                aria-label="Previous campaign"
                onClick={() =>
                  setActiveSlide(
                    (index) => (index + slides.length - 1) % slides.length,
                  )
                }
              >
                <ChevronLeft />
              </button>
              <span className="current-slide">
                {(activeSlide % slides.length) + 1} / {slides.length}
              </span>
              <button
                className="icon-button"
                aria-label="Next campaign"
                onClick={() =>
                  setActiveSlide((index) => (index + 1) % slides.length)
                }
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </section>
      )}
      <Edit
        title="New Arrivals"
        eyebrow="Just in"
        href="/shop/new-arrivals"
        records={products.filter((product) => product.newArrival)}
      />
      <Edit
        title="Best Sellers"
        eyebrow="Most worn"
        href="/shop/best-sellers"
        records={products.filter((product) => product.bestSeller)}
      />
      <section className="editorial-campaign">
        <Picture src="/images/campaign.webp" />
        <div className="store-frame campaign-copy">
          <p className="eyebrow">Selected styles</p>
          <h2 className="display">All good things.</h2>
          <p>Find something to wear on repeat in the Bengalina sale.</p>
          <Action href="/shop/sale" light>
            Shop sale
          </Action>
        </div>
      </section>
      <section className="store-section store-frame">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The finishing touches</p>
            <h2>Small details.</h2>
          </div>
          <Link href="/shop/accessories" className="text-link">
            Shop accessories <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <Products
          records={products
            .filter((product) => product.department === 'Accessories')
            .slice(0, 4)}
        />
      </section>
      <section className="newsletter">
        <p className="eyebrow">The Bengalina letter</p>
        <h2>Stay in the loop.</h2>
        <p>New collections and notes from our studio.</p>
        {subscribed ? (
          <p role="status">You’re on the demo list. Thanks for joining.</p>
        ) : (
          <form
            className="signup-form"
            onSubmit={(event) => {
              event.preventDefault()
              setSubscribed(true)
            }}
          >
            <label className="sr-only" htmlFor="newsletter-email">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              placeholder="Your email address"
              required
            />
            <button className="button">Sign up</button>
          </form>
        )}
      </section>
      <section className="store-section store-frame brand-story">
        <h2>Made for the everyday.</h2>
        <p>
          Bengalina is a Bangladesh-based clothing brand for the pieces you
          reach for most. Easy silhouettes, a familiar palette and details worth
          getting right.
        </p>
      </section>
    </>
  )
}

function matches(product: Product, query: string) {
  const text = [
    product.name,
    product.department,
    product.category,
    product.material,
    product.description,
    ...product.variants.map((variant) => variant.color),
  ]
    .join(' ')
    .toLowerCase()
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}

function slugify(value: string) {
  return value.toLowerCase().replace(/\s+/g, '-')
}

function colorOptions(product: Product) {
  return [
    ...new Map(
      product.variants.map((variant) => [variant.color, variant.colorHex]),
    ),
  ]
}

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children}
    </div>
  )
}

function PageHeading({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}

const catalogNames: Record<string, string> = {
  all: 'All clothing & accessories',
  men: 'Men',
  women: 'Women',
  accessories: 'Accessories',
  'new-arrivals': 'New Arrivals',
  'best-sellers': 'Best Sellers',
  sale: 'Sale',
}
const filterLabels = {
  category: 'Category',
  min: 'Minimum price',
  max: 'Maximum price',
  size: 'Size',
  color: 'Color',
  availability: 'Availability',
  fit: 'Fit',
}
type FilterKey = keyof typeof filterLabels
const blankFilters: Record<FilterKey, string> = {
  category: '',
  min: '',
  max: '',
  size: '',
  color: '',
  availability: '',
  fit: '',
}

function CatalogueRoute({ slug }: { slug: string }) {
  const params = useSearchParams()
  return (
    <Catalogue
      key={slug + params.toString()}
      slug={slug}
      query={params.get('q') || ''}
      category={params.get('category') || ''}
    />
  )
}

function Catalogue({
  slug,
  query,
  category,
}: {
  slug: string
  query: string
  category: string
}) {
  const { state } = useDemo()
  const [search, setSearch] = useState(query)
  const [filters, setFilters] = useState({ ...blankFilters, category })
  const [sort, setSort] = useState('newest')
  const [limit, setLimit] = useState(12)
  const [open, setOpen] = useState(false)
  const title = Object.hasOwn(catalogNames, slug) ? catalogNames[slug]
    : state.products.flatMap(product => product.collections ?? []).find(collection => collection.slug === slug)?.name
  if (!title) return <Missing />
  const base = state.products.filter((product) => {
    if (!product.published) return false
    if (slug === 'all') return true
    if (slug === 'new-arrivals') return product.newArrival
    if (slug === 'best-sellers') return product.bestSeller
    if (slug === 'sale') return price(product) < product.price || product.variants.some(variant => variant.salePrice != null)
    return slugify(product.department) === slug || !!product.collections?.some(collection => collection.slug === slug)
  })
  const categoryDepartment = (
    Object.keys(state.categories) as Department[]
  ).find((name) => slugify(name) === slug)
  const departmentCategories = categoryDepartment
    ? state.categories[categoryDepartment]
    : []
  const options = {
    category: [
      ...new Set([
        ...departmentCategories,
        ...base.map((product) => product.category),
        ...(category ? [category] : []),
      ]),
    ].sort(),
    size: [
      ...new Set(
        base.flatMap((product) =>
          product.variants.map((variant) => variant.size),
        ),
      ),
    ],
    color: [
      ...new Set(
        base.flatMap((product) =>
          product.variants.map((variant) => variant.color),
        ),
      ),
    ].sort(),
    fit: [
      ...new Set(base.map((product) => product.fit).filter(Boolean)),
    ].sort(),
    availability: ['In stock', 'Sold out'],
  }
  const records = base.filter((product) => {
    if (
      !matches(product, search) ||
      (filters.category &&
        slugify(product.category) !== slugify(filters.category))
    )
      return false
    const amount = price(product)
    if (
      (filters.min && amount < Number(filters.min)) ||
      (filters.max && amount > Number(filters.max))
    )
      return false
    if (filters.fit && filters.fit !== product.fit) return false
    const variants = product.variants.filter(
      (variant) =>
        (!filters.size || filters.size === variant.size) &&
        (!filters.color || filters.color === variant.color),
    )
    if (!variants.length) return false
    return (
      !filters.availability ||
      (filters.availability === 'In stock') ===
        variants.some((variant) => variant.stock > 0)
    )
  })
  if (sort === 'price-up') records.sort((a, b) => price(a) - price(b))
  if (sort === 'price-down') records.sort((a, b) => price(b) - price(a))
  if (sort === 'popular') {
    const sales = new Map<string, number>()
    for (const order of state.orders.filter(
      (entry) => entry.status !== 'Cancelled',
    )) {
      for (const item of order.items)
        sales.set(
          item.productId,
          (sales.get(item.productId) ?? 0) + item.quantity,
        )
    }
    records.sort(
      (a, b) =>
        (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0) ||
        Number(b.bestSeller) - Number(a.bestSeller),
    )
  }
  const active = (Object.keys(filters) as FilterKey[]).filter(
    (key) => filters[key],
  )
  function setFilter(key: FilterKey, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
    setLimit(12)
  }
  function clear() {
    setFilters(blankFilters)
    setSearch('')
    setLimit(12)
  }
  const filterBody = (
    <div className="catalogue-filters">
      <label className="stack">
        Search this collection
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setLimit(12)
          }}
          placeholder="Product, fabric or color"
        />
      </label>
      <fieldset>
        <legend>Price range (৳)</legend>
        <div className="filter-pair">
          <label className="stack">
            From
            <input
              type="number"
              value={filters.min}
              min={0}
              onChange={(event) => setFilter('min', event.target.value)}
              placeholder="0"
            />
          </label>
          <label className="stack">
            To
            <input
              type="number"
              value={filters.max}
              min={0}
              onChange={(event) => setFilter('max', event.target.value)}
              placeholder="2500"
            />
          </label>
        </div>
      </fieldset>
      {(['category', 'size', 'color', 'availability', 'fit'] as const)
        .filter((key) => options[key].length > 0)
        .map((key) => (
          <label key={key} className="stack">
            {filterLabels[key]}
            <select
              value={filters[key]}
              onChange={(event) => setFilter(key, event.target.value)}
            >
              <option value="">All</option>
              {options[key].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        ))}
      {(active.length > 0 || search) && (
        <button className="text-link" onClick={clear}>
          Clear all filters
        </button>
      )}
    </div>
  )
  return (
    <div className="store-frame">
      <PageHeading title={title}>
        {slug === 'sale'
          ? 'Selected pieces at a little less.'
          : 'Find the pieces you’ll wear on repeat.'}
      </PageHeading>
      {departmentCategories.length > 0 && (
        <nav
          className="department-categories"
          aria-label={title + ' categories'}
        >
          <Link
            href={'/shop/' + slug}
            aria-current={!filters.category ? 'page' : undefined}
          >
            All {title.toLowerCase()}
          </Link>
          {departmentCategories.map((label) => (
            <Link
              href={'/shop/' + slug + '?category=' + encodeURIComponent(label)}
              key={label}
              aria-current={filters.category === label ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <div className="catalogue-layout">
        {filterBody}
        <div>
          <div className="catalogue-toolbar">
            <button
              className="button secondary mobile-filter"
              type="button"
              onClick={() => setOpen(true)}
            >
              Filters{active.length ? ' (' + active.length + ')' : ''}
            </button>
            <p className="catalogue-count" role="status">
              {records.length} {records.length === 1 ? 'product' : 'products'}
            </p>
            <label>
              Sort{' '}
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="popular">Popularity</option>
                <option value="price-up">Price low to high</option>
                <option value="price-down">Price high to low</option>
              </select>
            </label>
          </div>
          {(active.length > 0 || search) && (
            <div className="filter-chips">
              {search && (
                <button type="button" onClick={() => setSearch('')}>
                  <span>Search: {search}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              )}
              {active.map((key) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setFilter(key, '')}
                >
                  <span>
                    {filterLabels[key]}: {filters[key]}
                  </span>
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          {records.length ? (
            <Products records={records.slice(0, limit)} />
          ) : (
            <Empty title="No matching products">
              <p>Try a different search or clear the filters.</p>
              <button
                type="button"
                className="button secondary"
                onClick={clear}
              >
                Clear all filters
              </button>
            </Empty>
          )}
          {records.length > limit && (
            <div className="center-action">
              <button
                type="button"
                className="button secondary"
                onClick={() => setLimit((value) => value + 12)}
              >
                Load more products
              </button>
            </div>
          )}
        </div>
      </div>
      {open && (
        <Dialog title="Filter products" onClose={() => setOpen(false)}>
          {filterBody}
          <div className="center-action">
            <button className="button" onClick={() => setOpen(false)}>
              View {records.length} products
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

function Quantity({
  value,
  max,
  name,
  onChange,
}: {
  value: number
  max: number
  name: string
  onChange: (value: number) => void
}) {
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label={'Decrease ' + name + ' quantity'}
        disabled={value <= 1 || max <= 0}
        onClick={() => onChange(Math.min(value - 1, max))}
      >
        <Minus size={15} aria-hidden="true" />
      </button>
      <output aria-label={name + ' quantity'}>{value}</output>
      <button
        type="button"
        aria-label={'Increase ' + name + ' quantity'}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  )
}

function ProductOptions({
  product,
  full = false,
}: {
  product: Product
  full?: boolean
}) {
  const { addCart, state, toggleWishlist } = useDemo()
  const colors = colorOptions(product)
  const [color, setColor] = useState(colors[0]?.[0] ?? '')
  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [guide, setGuide] = useState(false)
  const [feedback, setFeedback] = useState<{
    message: string
    error: boolean
  } | null>(null)
  const activeColor = colors.some(([name]) => name === color)
    ? color
    : colors[0]?.[0]
  const choices = product.variants.filter(
    (variant) => variant.color === activeColor,
  )
  const matching =
    choices.find((variant) => variant.size === size) ??
    (choices.length === 1 && /^one size$|^os$/i.test(choices[0].size)
      ? choices[0]
      : undefined)
  const remaining = matching
    ? Math.max(
        0,
        matching.stock -
          (state.cart.find(
            (item) =>
              item.productId === product.id && item.variantId === matching.id,
          )?.quantity ?? 0),
      )
    : 0
  const saved = state.wishlist.includes(product.id)
  function resetSelection() {
    setQuantity(1)
    setFeedback(null)
  }
  function add() {
    if (!matching || remaining < quantity) return
    const issue = addCart(product.id, matching.id, quantity)
    setFeedback({
      message: issue || 'Added to your bag.',
      error: Boolean(issue),
    })
    if (!issue) setQuantity(1)
  }
  return (
    <>
      {full && <Price product={matching?.price === undefined ? product : {
        ...product, price: matching.price, salePrice: matching.salePrice ?? null,
      }} />}
      <div className="product-options">
        <fieldset>
          <legend>Color{activeColor ? ' · ' + activeColor : ''}</legend>
          <div className="option-list">
            {colors.map(([name, hex]) => (
              <button
                key={name}
                type="button"
                aria-pressed={activeColor === name}
                onClick={() => {
                  setColor(name)
                  setSize('')
                  resetSelection()
                }}
              >
                <span className="swatch-dot" style={{ background: hex }} />
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Size</legend>
          <div className="option-list">
            {choices.map((variant) => (
              <button
                key={variant.id}
                type="button"
                disabled={variant.stock <= 0}
                aria-label={
                  variant.size + (variant.stock <= 0 ? ' sold out' : '')
                }
                aria-pressed={matching?.id === variant.id}
                onClick={() => {
                  setSize(variant.size)
                  resetSelection()
                }}
              >
                {variant.size}
              </button>
            ))}
          </div>
          {full && (
            <button
              className="text-link"
              type="button"
              onClick={() => setGuide(true)}
            >
              Size guide
            </button>
          )}
        </fieldset>
        <small>
          {matching
            ? matching.stock <= 0
              ? 'Sold out'
              : remaining
                ? remaining + ' available to add'
                : 'All available units of this variant are in your bag'
            : choices.some((variant) => variant.stock > 0)
              ? 'Select a size to check availability'
              : 'This color is sold out'}
        </small>
        <div className="product-purchase">
          <Quantity
            value={quantity}
            max={remaining}
            name={product.name}
            onChange={setQuantity}
          />
          <button
            className="button"
            type="button"
            disabled={!matching || remaining < quantity}
            onClick={add}
          >
            <ShoppingBag aria-hidden="true" /> Add to bag
          </button>
          {full && (
            <button
              className="icon-button"
              type="button"
              aria-pressed={saved}
              aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
              onClick={() => toggleWishlist(product.id)}
            >
              <Heart
                aria-hidden="true"
                fill={saved ? 'currentColor' : 'none'}
              />
            </button>
          )}
        </div>
        {feedback && (
          <p
            className={'notice' + (feedback.error ? ' error' : '')}
            role={feedback.error ? 'alert' : 'status'}
          >
            {feedback.message}{' '}
            {!feedback.error && (
              <Link className="text-link" href="/cart">
                View bag <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </p>
        )}
      </div>
      {guide && (
        <Dialog title="Size guide" onClose={() => setGuide(false)}>
          <div className="info-copy">
            <p>
              Measure around the fullest point of your chest or bust and compare
              with the sample garment guide.
            </p>
            <p>
              XS 32–34 in · S 34–36 in · M 36–38 in · L 38–40 in · XL 40–42 in
            </p>
            <p>
              Use your usual size for the intended fit, or size up for a looser
              fit.
            </p>
          </div>
        </Dialog>
      )}
    </>
  )
}

function ProductDetail({ id }: { id: string }) {
  const { state } = useDemo()
  const [index, setIndex] = useState(0)
  const product = state.products.find(
    (record) => (record.id === id || record.catalogueId === id.toLowerCase()) && record.published,
  )
  if (!product) return <Missing />
  const images = [
    ...new Set([product.image, ...product.images].filter(Boolean)),
  ]
  const related = state.products.filter(
    (record) =>
      record.id !== product.id &&
      record.department === product.department &&
      record.published,
  )
  return (
    <div className="store-frame">
      <p className="detail-breadcrumb">
        <Link
          className="text-link"
          href={'/shop/' + slugify(product.department)}
        >
          <ArrowLeft aria-hidden="true" /> {product.department}
        </Link>
      </p>
      <div className="detail-layout">
        <div>
          <div className="detail-image">
            <Picture
              src={images[index] ?? product.image}
              alt={product.name + ' · view ' + (index + 1)}
              eager
            />
          </div>
          {images.length > 1 && (
            <div className="detail-thumbs">
              {images.map((image, position) => (
                <button
                  key={image}
                  type="button"
                  aria-pressed={position === index}
                  aria-label={'View product image ' + (position + 1)}
                  onClick={() => setIndex(position)}
                >
                  <Picture src={image} />
                </button>
              ))}
            </div>
          )}
        </div>
        <section className="detail-summary">
          <p className="eyebrow">{product.category}</p>
          <h1>{product.name}</h1>
          <ProductOptions product={product} full />
          <div className="detail-disclosures">
            {[
              ['Description', product.description],
              ['Fabric & material', product.material],
              ['Fit', product.fit],
              ['Care instructions', product.care],
              [
                'Delivery & returns',
                'Standard and express delivery are available in this prototype. For sample delivery and return information, visit Delivery & returns.',
              ],
            ].map(([name, copy], position) => (
              <details key={name} open={position === 0}>
                <summary>{name}</summary>
                <p>{copy}</p>
                {position === 4 && (
                  <Link className="text-link" href="/info/delivery">
                    Delivery & returns
                  </Link>
                )}
              </details>
            ))}
          </div>
        </section>
      </div>
      <Edit
        title="You might also like"
        eyebrow="Complete the look"
        href={'/shop/' + slugify(product.department)}
        records={related}
      />
    </div>
  )
}

function Summary({
  id,
  subtotal,
  fee,
  shippingDiscount,
  discount,
  children,
}: {
  id?: string
  subtotal: number
  fee: number
  shippingDiscount: number
  discount: number
  children?: ReactNode
}) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className="summary-panel">
      <h2>Order summary</h2>
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div>
            <dt>Coupon discount</dt>
            <dd>−{money(discount)}</dd>
          </div>
        )}
        <div>
          <dt>Delivery</dt>
          <dd>{money(fee)}</dd>
        </div>
        {shippingDiscount > 0 && (
          <div>
            <dt>Delivery discount</dt>
            <dd>−{money(shippingDiscount)}</dd>
          </div>
        )}
        <div className="total-row">
          <dt>Total</dt>
          <dd>{money(subtotal + fee - discount - shippingDiscount)}</dd>
        </div>
      </dl>
      {children}
    </section>
  )
}

function CouponForm({
  initial = '',
  message,
  onApply,
}: {
  initial?: string
  message?: string
  onApply: (code: string) => void
}) {
  const [draft, setDraft] = useState(initial)
  const inputId = useId()
  return (
    <div className="store-form">
      <div className="coupon-control">
        <label htmlFor={inputId}>Coupon code</label>
        <span className="input-action">
          <input
            id={inputId}
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onApply(draft.trim().toUpperCase())
              }
            }}
            placeholder="Enter code"
          />
          <button
            type="button"
            className="button secondary"
            onClick={() => onApply(draft.trim().toUpperCase())}
          >
            Apply
          </button>
        </span>
      </div>
      {message && <small role="status">{message}</small>}
    </div>
  )
}

function Cart() {
  const { state, setCart, postgresCatalogue } = useDemo()
  const [coupon, setCoupon] = useState('')
  const [issue, setIssue] = useState('')
  const items = cartItems(state)
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  )
  const fee = deliveryFee(subtotal, 'Standard')
  const quote = couponQuote(state, coupon, subtotal, fee)
  const checkoutHref =
    '/checkout' +
    (!postgresCatalogue && coupon && !quote.error ? '?coupon=' + encodeURIComponent(coupon) : '')
  const invalid = state.cart.filter(
    (line) =>
      !items.some(
        (item) =>
          item.productId === line.productId &&
          item.variantId === line.variantId,
      ),
  )
  const overStock = items.some(
    (item) =>
      item.quantity > stockFor(state.products, item.productId, item.variantId),
  )
  return (
    <div className="store-frame">
      <PageHeading title="Your bag">
        {items.length
          ? 'Review your pieces and their selected options.'
          : undefined}
      </PageHeading>
      {state.cart.length ? (
        <div className="commerce-layout">
          <div>
            {issue && (
              <p className="notice error" role="alert">
                {issue}
              </p>
            )}
            {overStock && (
              <p className="notice error" role="alert">
                Some quantities exceed current stock. Update or remove these
                items before checkout.
              </p>
            )}
            {items.map((item) => (
              <article
                className="cart-row"
                key={item.productId + item.variantId}
              >
                <Link
                  className="cart-thumb"
                  href={'/product/' + item.productId}
                >
                  <Picture src={item.image} alt={item.name} />
                </Link>
                <div className="cart-description">
                  <h2>
                    <Link href={'/product/' + item.productId}>{item.name}</Link>
                  </h2>
                  <small>
                    {item.color} · {item.size} · {money(item.price)} each
                  </small>
                  <Quantity
                    value={item.quantity}
                    max={stockFor(
                      state.products,
                      item.productId,
                      item.variantId,
                    )}
                    name={item.name}
                    onChange={(value) =>
                      setIssue(
                        setCart(item.productId, item.variantId, value) || '',
                      )
                    }
                  />
                  <button
                    type="button"
                    className="text-link"
                    aria-label={'Remove ' + item.name}
                    onClick={() =>
                      setIssue(setCart(item.productId, item.variantId, 0) || '')
                    }
                  >
                    Remove
                  </button>
                </div>
                <strong className="row-total">
                  {money(item.price * item.quantity)}
                </strong>
              </article>
            ))}
            {invalid.map((line) => (
              <div
                className="notice error"
                key={line.productId + line.variantId}
              >
                This item is no longer listed.{' '}
                <button
                  type="button"
                  className="text-link"
                  onClick={() =>
                    setIssue(setCart(line.productId, line.variantId, 0) || '')
                  }
                >
                  Remove unavailable item
                </button>
              </div>
            ))}
            <Link className="text-link" href="/shop/all">
              <ArrowLeft aria-hidden="true" /> Continue shopping
            </Link>
          </div>
          <Summary subtotal={subtotal} fee={fee} {...quote}>
            {!postgresCatalogue && <CouponForm
              message={quote.error || (coupon ? coupon + ' applied' : '')}
              onApply={setCoupon}
            />}
            {overStock || invalid.length > 0 || !items.length ? (
              <button className="button" disabled>
                Proceed to checkout
              </button>
            ) : (
              <Action href={checkoutHref}>Proceed to checkout</Action>
            )}
          </Summary>
        </div>
      ) : (
        <div className="compact-page">
          <Empty title="Your bag is empty">
            <Action href="/shop/new-arrivals">Explore new arrivals</Action>
          </Empty>
        </div>
      )}
    </div>
  )
}

function stockFor(products: Product[], productId: string, variantId: string) {
  return (
    products
      .find((product) => product.id === productId)
      ?.variants.find((variant) => variant.id === variantId)?.stock ?? 0
  )
}

const paymentChoices = ['Mobile payment', 'Card', 'Cash on delivery'] as const
const sessionReceipts = new Set<string>()
const emptyCustomer: Customer = {
  name: '',
  phone: '',
  email: '',
  division: '',
  district: '',
  area: '',
  address: '',
}

function CheckoutRoute() {
  const params = useSearchParams()
  const coupon = params.get('coupon') || ''
  return <Checkout key={coupon} initialCoupon={coupon} />
}

function Checkout({ initialCoupon }: { initialCoupon: string }) {
  const { state, placeOrder, update: updateStore, postgresCatalogue } = useDemo()
  const submitting = useRef(false)
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  const [customer, setCustomer] = useState(emptyCustomer)
  const [delivery, setDelivery] = useState<Delivery>('Standard')
  const [method, setMethod] = useState<Method>(postgresCatalogue ? 'Cash on delivery' : 'Mobile payment')
  const [coupon, setCoupon] = useState(initialCoupon)
  const [payment, setPayment] = useState(false)
  const [issue, setIssue] = useState('')
  const [completed, setCompleted] = useState(false)
  const items = cartItems(state)
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  )
  const fee = deliveryFee(subtotal, delivery, customer.district)
  const quote = postgresCatalogue ? { discount: 0, shippingDiscount: 0, error: '' }
    : couponQuote(state, coupon, subtotal, fee, customer.phone)
  const phoneValid = /^01[3-9]\d{8}$/.test(normalizePhone(customer.phone))
  function update(field: keyof Customer, value: string) {
    setCustomer((current) => ({
      ...current,
      [field]: value,
      ...(field === 'division' ? { district: '' } : {}),
    }))
  }
  async function finish() {
    if (postgresCatalogue) {
      if (submitting.current) return
      submitting.current = true
      setBusy(true)
      try {
        const payload = { customer, delivery, lines: state.cart }
        const fingerprint = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)))))
        let previous = attempt.current
        try { previous ??= JSON.parse(sessionStorage.getItem('bengalina-guest-attempt') ?? 'null') } catch {}
        const key = previous?.fingerprint === fingerprint ? previous.key : hex(crypto.getRandomValues(new Uint8Array(32)))
        attempt.current = { fingerprint, key }
        // Persist before submitting so a reload can recover an ambiguous result.
        sessionStorage.setItem('bengalina-guest-attempt', JSON.stringify(attempt.current))
        const result = await guestRequest<{ reference: string }>({ operation: 'place', ...payload, key })
        sessionStorage.setItem('bengalina-guest-' + result.reference, key)
        sessionStorage.removeItem('bengalina-guest-attempt')
        setCompleted(true)
        updateStore(current => ({ ...current, cart: [] }))
        router.push('/order/' + result.reference)
      } catch (error) {
        setIssue(error instanceof Error ? error.message : 'Checkout is unavailable. Try again.')
      } finally {
        submitting.current = false
        setBusy(false)
      }
      return
    }
    const result = placeOrder(customer, method, coupon, delivery)
    if ('error' in result) {
      setIssue(result.error)
      setPayment(false)
      return
    }
    sessionReceipts.add(result.order.id)
    try {
      window.sessionStorage.setItem(
        'bengalina-receipt-' + result.order.id,
        'visible',
      )
    } catch {}
    setCompleted(true)
    router.push('/order/' + result.order.id)
  }
  function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIssue('')
    if (!phoneValid) {
      setIssue('Enter a valid Bangladesh mobile number, such as 01700000000.')
      return
    }
    if (quote.error) {
      setIssue('Change or remove the current coupon before you continue.')
      return
    }
    if (method === 'Cash on delivery') finish()
    else setPayment(true)
  }
  if (completed)
    return (
      <div className="store-frame compact-page">
        <PageHeading title="Opening your order" />
      </div>
    )
  if (!items.length)
    return (
      <div className="store-frame compact-page">
        <PageHeading title="Checkout" />
        <Empty title="Your bag is empty">
          <Action href="/shop/all">Find your essentials</Action>
        </Empty>
      </div>
    )
  return (
    <div className="store-frame">
      <PageHeading title="Checkout">
        {postgresCatalogue ? 'Local guest checkout. Cash on delivery only.' : 'Demo checkout. Enter sample contact and delivery information only.'}
      </PageHeading>
      <a className="checkout-review" href="#checkout-review">
        <span>
          Estimated total{' '}
          <strong>
            {money(subtotal + fee - quote.discount - quote.shippingDiscount)}
          </strong>
        </span>
        <span>
          Review order <ArrowDownRight size={15} aria-hidden="true" />
        </span>
      </a>
      <div className="commerce-layout checkout-layout">
        <form className="store-form" id="checkout-details" onSubmit={checkout}>
          <h2>Delivery details</h2>
          <div className="checkout-grid">
            <label className="stack">
              Customer name
              <input
                autoComplete="name"
                required
                value={customer.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Sample Customer"
              />
            </label>
            <label className="stack">
              Phone number
              <input
                autoComplete="tel"
                type="tel"
                required
                value={customer.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="01700000000"
              />
            </label>
            <label className="stack wide">
              Email (optional)
              <input
                autoComplete="email"
                type="email"
                value={customer.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="sample@example.com"
              />
            </label>
            <div className="checkout-field">
              <label htmlFor="checkout-division">Division</label>
              <select
                id="checkout-division"
                required
                value={customer.division}
                onChange={(event) => update('division', event.target.value)}
              >
                <option value="">Select division</option>
                {Object.keys(districtMap).map((division) => (
                  <option key={division}>{division}</option>
                ))}
              </select>
            </div>
            <div className="checkout-field">
              <label htmlFor="checkout-district">District</label>
              <select
                id="checkout-district"
                required
                disabled={!customer.division}
                value={customer.district}
                onChange={(event) => update('district', event.target.value)}
              >
                <option value="">Select district</option>
                {(districtMap[customer.division] ?? []).map((district) => (
                  <option key={district}>{district}</option>
                ))}
              </select>
            </div>
            <label className="stack wide">
              Area
              <input
                required
                value={customer.area}
                onChange={(event) => update('area', event.target.value)}
                placeholder="Dhanmondi"
              />
            </label>
            <label className="stack wide">
              Detailed address
              <input
                autoComplete="street-address"
                required
                value={customer.address}
                onChange={(event) => update('address', event.target.value)}
                placeholder="House 10, Road 7"
              />
            </label>
          </div>
          <fieldset>
            <legend>Delivery option</legend>
            {(['Standard', 'Express'] as const).map((option) => (
              <label className="filter-check" key={option}>
                <input
                  type="radio"
                  name="delivery"
                  checked={delivery === option}
                  onChange={() => setDelivery(option)}
                />
                {option} ·{' '}
                {money(deliveryFee(subtotal, option, customer.district))}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>{postgresCatalogue ? 'Payment method' : 'Demo payment method'}</legend>
            {(postgresCatalogue ? ['Cash on delivery'] as const : paymentChoices).map((option) => (
              <label className="filter-check" key={option}>
                <input
                  type="radio"
                  name="payment"
                  checked={method === option}
                  onChange={() => setMethod(option)}
                />
                {option === 'Cash on delivery'
                  ? option
                  : 'Simulated ' + option.toLowerCase()}
              </label>
            ))}
          </fieldset>
          <p className="notice">
            {postgresCatalogue ? 'No online payment is collected.' : 'No money is collected. Payment simulations use outcome buttons and ask for no credentials.'}
          </p>
        </form>
        <Summary id="checkout-review" subtotal={subtotal} fee={fee} {...quote}>
          <ul className="checkout-items">
            {items.map((item) => (
              <li key={item.productId + item.variantId}>
                {item.name} · {item.color} / {item.size} × {item.quantity}
              </li>
            ))}
          </ul>
          {!postgresCatalogue && <CouponForm
            initial={initialCoupon}
            message={quote.error || (coupon ? coupon + ' applied' : '')}
            onApply={setCoupon}
          />}
          {issue && (
            <p className="notice error" role="alert">
              {issue}
            </p>
          )}
          <button className="button" form="checkout-details" type="submit" disabled={busy}>
            {postgresCatalogue ? (busy ? 'Placing order…' : 'Place order') : method === 'Cash on delivery'
              ? 'Place demo order'
              : 'Continue to demo payment'}
            <ArrowRight aria-hidden="true" />
          </button>
          <Link href="/cart" className="text-link">
            <ArrowLeft aria-hidden="true" /> Back to your bag
          </Link>
        </Summary>
      </div>
      {payment && (
        <Dialog
          title="Simulate payment"
          onClose={() => {
            setPayment(false)
            setIssue('Payment cancelled. Your bag is still available.')
          }}
        >
          <div className="store-form">
            <p>
              Choose an outcome for the demo payment of{' '}
              {money(subtotal + fee - quote.discount - quote.shippingDiscount)}.
            </p>
            <button type="button" className="button" onClick={finish}>
              Simulate successful payment
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setPayment(false)
                setIssue(
                  'Simulated payment failed. Try again or choose a different payment method.',
                )
              }}
            >
              Simulate failed payment
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setPayment(false)
                setIssue('Payment cancelled. Your bag is still available.')
              }}
            >
              Simulate cancelled payment
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

async function guestRequest<T>(body: object): Promise<T> {
  const response = await fetch('/api/guest-orders', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), cache: 'no-store',
  })
  const result = await response.json()
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Guest orders are unavailable.')
  return result as T
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

function GuestTracking({ reference: initial = '' }: { reference?: string }) {
  const [reference, setReference] = useState(initial)
  const [key, setKey] = useState('')
  const [receiptKey, setReceiptKey] = useState('')
  const [order, setOrder] = useState<GuestReceipt | null>(null)
  const [issue, setIssue] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!initial) return
    let active = true
    let saved = ''
    try { saved = sessionStorage.getItem('bengalina-guest-' + initial) ?? '' } catch {}
    if (!saved) return
    guestRequest<GuestReceipt>({ operation: 'lookup', reference: initial, key: saved })
      .then(result => { if (active) { setOrder(result); setReceiptKey(saved) } })
      .catch(() => { if (active) setIssue('Unable to open this receipt. Enter your access key to try again.') })
    return () => { active = false }
  }, [initial])

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setOrder(null)
    setReceiptKey('')
    setIssue('')
    try {
      const result = await guestRequest<GuestReceipt>({ operation: 'lookup', reference: reference.trim().toUpperCase(), key: key.trim() })
      setOrder(result)
      setKey('')
    } catch (error) {
      setIssue(error instanceof Error ? error.message : 'Order lookup is unavailable.')
    } finally { setBusy(false) }
  }

  return <div className="store-frame compact-page">
    <PageHeading title={order && initial ? 'Order received' : 'Track an order'}>
      Use your order reference and receipt access key.
    </PageHeading>
    {!order && <form className="store-form track-form" onSubmit={lookup}>
      <label className="stack">Order reference
        <input required maxLength={27} value={reference} onChange={event => setReference(event.target.value)} />
      </label>
      <label className="stack">Receipt access key
        <input required autoComplete="off" spellCheck={false} maxLength={64} value={key} onChange={event => setKey(event.target.value)} />
      </label>
      <button type="submit" className="button" disabled={busy}>{busy ? 'Finding order…' : 'Find order'}</button>
    </form>}
    {issue && <p role="alert" className="notice error">{issue}</p>}
    {order && <div className="info-copy">
      <p className="notice" role="status"><strong>{order.reference}</strong> · {order.status} · Cash on delivery</p>
      {receiptKey && <label className="stack">Save this receipt access key for tracking
        <input readOnly value={receiptKey} />
      </label>}
      <p>{order.delivery} delivery · Ordered {new Date(order.createdAt).toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' })}</p>
      {order.status === 'Pending' && <p>Reserved until {new Date(order.expiresAt).toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' })}.</p>}
      <ul className="checkout-items">
        {order.items.map((item, index) => <li key={index}>{item.name} · {item.color} / {item.size} · {item.quantity} × {money(item.price)}</li>)}
      </ul>
      <Summary subtotal={order.subtotal} fee={order.fee} discount={0} shippingDiscount={0} />
    </div>}
  </div>
}

function Receipt({ order }: { order: Order }) {
  return (
    <div className="info-copy">
      <p className="notice" role="status">
        <strong>{order.id}</strong> · {order.status} · {order.payment}
      </p>
      <section>
        <h2>Purchased items</h2>
        {order.items.map((item) => (
          <article className="cart-row" key={item.productId + item.variantId}>
            <div className="cart-thumb">
              <Picture src={item.image} alt={item.name} />
            </div>
            <div className="cart-description">
              <h3>{item.name}</h3>
              <small>
                {item.color} · {item.size} · {item.quantity} ×{' '}
                {money(item.price)}
              </small>
            </div>
            <strong className="row-total">
              {money(item.price * item.quantity)}
            </strong>
          </article>
        ))}
      </section>
      <Summary
        subtotal={order.subtotal}
        discount={order.discount}
        fee={order.fee}
        shippingDiscount={0}
      />
      <section>
        <h2>Order history</h2>
        <ul className="checkout-items">
          {order.history.map((entry, index) => (
            <li key={entry.date + index}>
              {entry.status} ·{' '}
              {new Date(entry.date).toLocaleDateString('en-BD', {
                timeZone: 'Asia/Dhaka',
              })}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function OrderPage({ id }: { id: string }) {
  const { state } = useDemo()
  const [accessible, setAccessible] = useState(false)
  useEffect(() => {
    let visible = sessionReceipts.has(id)
    try {
      visible ||=
        window.sessionStorage.getItem('bengalina-receipt-' + id) === 'visible'
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAccessible(visible)
  }, [id])
  const order = state.orders.find((entry) => entry.id === id)
  return (
    <div className="store-frame compact-page">
      {order && accessible ? (
        <>
          <PageHeading title="Order confirmed">
            Save your order reference to check the status later.
          </PageHeading>
          <Receipt order={order} />
          <div className="center-action">
            <Action href="/shop/all">Continue shopping</Action>
          </div>
        </>
      ) : (
        <>
          <PageHeading title="Find your order" />
          <Empty title="Verify your order details">
            <p>Use your order reference and the phone number from checkout.</p>
            <Action href="/track">Look up an order</Action>
          </Empty>
        </>
      )}
    </div>
  )
}

function Track() {
  const { state } = useDemo()
  const [reference, setReference] = useState('')
  const [phone, setPhone] = useState('')
  const [verified, setVerified] = useState<{
    id: string
    phone: string
  } | null>(null)
  const [error, setError] = useState('')
  const order =
    verified &&
    state.orders.find(
      (entry) =>
        entry.id === verified.id &&
        normalizePhone(entry.customer.phone) === verified.phone,
    )
  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = reference.trim().toUpperCase()
    const normalized = normalizePhone(phone)
    if (
      state.orders.some(
        (entry) =>
          entry.id.toUpperCase() === id &&
          normalizePhone(entry.customer.phone) === normalized,
      )
    ) {
      const actualId =
        state.orders.find((entry) => entry.id.toUpperCase() === id)?.id ?? id
      setVerified({ id: actualId, phone: normalized })
      setError('')
    } else {
      setVerified(null)
      setError('No demo order matched that reference and phone number.')
    }
  }
  return (
    <div className="store-frame compact-page">
      <PageHeading title="Track an order">
        Find a demo order with the reference and phone number from checkout.
      </PageHeading>
      <form className="store-form track-form" onSubmit={verify}>
        <label className="stack">
          Order reference
          <input
            required
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
        </label>
        <label className="stack">
          Phone number
          <input
            required
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        <button type="submit" className="button">
          Find order
        </button>
      </form>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {order && <Receipt order={order} />}
    </div>
  )
}

function Wishlist() {
  const { state } = useDemo()
  const records = state.products.filter(
    (product) => product.published && state.wishlist.includes(product.id),
  )
  return (
    <div className="store-frame compact-wishlist">
      <PageHeading title="Your wishlist" />
      {records.length ? (
        <Products records={records} />
      ) : (
        <Empty title="No saved pieces yet">
          <p>Tap the heart on any product to save it here.</p>
          <Action href="/shop/all">Explore the collection</Action>
        </Empty>
      )}
    </div>
  )
}

const information: Record<string, [string, string]> = {
  delivery: [
    'Delivery & returns',
    'This demo estimates standard delivery at ৳80 in Dhaka and ৳120 outside Dhaka. Standard delivery is complimentary on merchandise orders of ৳3,000 or more. Express delivery is ৳150. Demo orders are never shipped. For a real store, the exchange and return terms would be confirmed at launch.',
  ],
  privacy: [
    'Privacy',
    'The prototype stores its cart, wishlist and demo orders in this browser. Use sample information when testing checkout. You can clear this information from the demo admin settings.',
  ],
  terms: [
    'Terms',
    'Bengalina’s prototype is for exploring the shopping experience. All prices and stock are sample values and demo orders have no financial or delivery obligations.',
  ],
  contact: [
    'Contact',
    'Bengalina is based in Dhaka, Bangladesh. The storefront’s sample contact address is hello@bengalina.example.',
  ],
}

function Info({ slug }: { slug: string }) {
  const entry = information[slug]
  if (!entry) return <Missing />
  return (
    <div className="store-frame compact-page">
      <PageHeading title={entry[0]} />
      <div className="info-copy">
        <p>{entry[1]}</p>
        <Link href="/" className="text-link">
          <ArrowLeft aria-hidden="true" /> Back to Bengalina
        </Link>
      </div>
    </div>
  )
}

function Missing() {
  return (
    <div className="store-frame compact-page">
      <PageHeading title="Page unavailable" />
      <Empty title="Let’s find something else">
        <Action href="/shop/all">Explore the collection</Action>
      </Empty>
    </div>
  )
}

export default function Store({ segments }: { segments: string[] }) {
  const { storageError, postgresCatalogue } = useDemo()
  const [route, slug = ''] = segments
  let content: ReactNode
  switch (route) {
    case undefined:
      content = <Home />
      break
    case 'shop':
      content = (
        <Suspense
          fallback={
            <div className="store-frame">
              <PageHeading title="Loading the collection" />
            </div>
          }
        >
          <CatalogueRoute slug={slug || 'all'} />
        </Suspense>
      )
      break
    case 'product':
      content = <ProductDetail key={slug} id={slug} />
      break
    case 'cart':
      content = <Cart />
      break
    case 'checkout':
      content = (
        <Suspense
          fallback={
            <div className="store-frame">
              <PageHeading title="Checkout" />
            </div>
          }
        >
          <CheckoutRoute />
        </Suspense>
      )
      break
    case 'order':
      content = postgresCatalogue ? <GuestTracking key={slug} reference={slug} /> : <OrderPage id={slug} />
      break
    case 'track':
      content = postgresCatalogue ? <GuestTracking /> : <Track />
      break
    case 'wishlist':
      content = <Wishlist />
      break
    case 'info':
      content = <Info slug={slug} />
      break
    default:
      content = <Missing />
  }
  return (
    <div className="store">
      <a className="skip-store" href="#store-main">
        Skip to content
      </a>
      <Header />
      <main className="store-main" id="store-main">
        {storageError && (
          <p className="notice error" role="alert">
            This browser could not save your demo changes. You can still use
            them until you refresh the page.
          </p>
        )}
        {content}
      </main>
      <Footer />
      {!route && <PromoPopup />}
    </div>
  )
}

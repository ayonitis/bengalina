'use client'
import Link from 'next/link'
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  ArrowUpRight,
  Package,
  LayoutDashboard,
  Layers3,
  Boxes,
  ClipboardList,
  Ticket,
  ImageIcon,
  Settings,
  LogOut,
  Menu,
  X,
  GripVertical,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useDemo } from '../lib/demo'
import {
  canMove,
  lowStockThreshold,
  money,
  statuses,
  type Banner,
  type Order,
  type Status,
} from '../lib/model'
import {
  AdminProducts,
  AdminInventory,
  AdminCategories,
  AdminCoupons,
} from './admin-management'
const routes = [
  ['overview', 'Overview', LayoutDashboard],
  ['products', 'Products', Package],
  ['categories', 'Categories', Layers3],
  ['inventory', 'Inventory', Boxes],
  ['orders', 'Orders', ClipboardList],
  ['promotions', 'Promotions & Coupons', Ticket],
  ['banners', 'Banners', ImageIcon],
  ['settings', 'Settings', Settings],
] as const
const timestamp = (date: string) =>
  new Date(date).toLocaleDateString('en-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  })
const accents = [
  '#928878',
  '#b9ac93',
  '#737d68',
  '#63614f',
  '#a49172',
  '#c6af9d',
]
export default function Admin({ section }: { section: string }) {
  const [inside, setInside] = useState(false)
  const navigation = useRef<HTMLDialogElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const { storageError } = useDemo()
  useEffect(() => {
    let active = false
    try {
      active = sessionStorage.getItem('bengalina-admin') === 'yes'
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInside(active)
  }, [])
  useEffect(() => {
    const compact = window.matchMedia('(max-width: 900px)')
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches || !navigation.current?.open) return
      navigation.current.close()
      sidebar.current
        ?.querySelector<HTMLElement>('[aria-current="page"]')
        ?.focus()
    }
    compact.addEventListener('change', closeOnDesktop)
    return () => compact.removeEventListener('change', closeOnDesktop)
  }, [])
  function access(active: boolean) {
    try {
      sessionStorage.setItem('bengalina-admin', active ? 'yes' : 'no')
    } catch {}
    setInside(active)
  }
  if (!inside)
    return (
      <main className="a-login">
        <div className="a-login-image" aria-hidden="true" />
        <div className="a-login-copy">
          <Link className="a-wordmark" href="/">
            Bengalina<span>.</span>
          </Link>
          <p className="a-kicker">STORE ADMINISTRATION</p>
          <h1>Demo workspace</h1>
          <p>
            Explore the Bengalina catalogue, orders and campaigns using sample
            data stored in this browser.
          </p>
          <button className="a-button" onClick={() => access(true)}>
            Enter demo admin <ArrowUpRight size={17} />
          </button>
          <Link href="/">Return to storefront</Link>
        </div>
      </main>
    )
  const title = routes.find(([slug]) => slug === section)?.[1] ?? 'Admin'
  const sections: Record<string, ReactNode> = {
    overview: <Overview />,
    products: <AdminProducts />,
    inventory: <AdminInventory />,
    categories: <AdminCategories />,
    orders: <Orders />,
    promotions: <AdminCoupons />,
    banners: <Banners />,
    settings: <AdminSettings />,
  }
  const menu = (
    <>
      <Link
        className="a-wordmark"
        href="/admin"
        onClick={() => navigation.current?.close()}
      >
        Bengalina<span>.</span>
      </Link>
      <p className="a-kicker">Store administration</p>
      <nav aria-label="Admin sections">
        {routes.map(([slug, label, Icon]) => (
          <Link
            key={slug}
            href={slug === 'overview' ? '/admin' : '/admin/' + slug}
            aria-current={slug === section ? 'page' : undefined}
            onClick={() => navigation.current?.close()}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      <Link
        className="a-storefront"
        href="/"
        onClick={() => navigation.current?.close()}
      >
        View storefront <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </>
  )
  return (
    <div className="a-shell">
      <a className="a-skip" href="#admin-main">
        Skip to content
      </a>
      <aside ref={sidebar} className="a-sidebar">
        {menu}
      </aside>
      <dialog
        id="admin-sidebar"
        ref={navigation}
        className="a-navigation"
        aria-label="Admin navigation"
      >
        <div className="a-sidebar">
          <form method="dialog">
            <button
              type="submit"
              className="a-nav-close"
              aria-label="Close admin navigation"
            >
              <X size={21} aria-hidden="true" />
            </button>
          </form>
          {menu}
        </div>
      </dialog>
      <div className="a-body">
        <header className="a-header">
          <button
            type="button"
            className="a-nav-toggle"
            aria-controls="admin-sidebar"
            aria-haspopup="dialog"
            aria-label="Toggle admin navigation"
            onClick={() => navigation.current?.showModal()}
          >
            <Menu size={22} />
          </button>
          <span>{title}</span>
          <details className="a-profile">
            <summary>Demo admin</summary>
            <button className="a-secondary" onClick={() => access(false)}>
              <LogOut size={15} /> Sign out
            </button>
          </details>
        </header>
        <main id="admin-main" className="a-content">
          <p className="a-kicker">BENGALINA DEMO</p>
          <h1>{title}</h1>
          {storageError && (
            <p role="alert">
              Browser storage is unavailable. Recent changes may disappear after
              a refresh.
            </p>
          )}
          {sections[section] ?? (
            <p>
              This admin section could not be found.{' '}
              <Link href="/admin">Go to overview</Link>.
            </p>
          )}
        </main>
      </div>
    </div>
  )
}
function Overview() {
  const { state } = useDemo()
  const [today] = useState(() => Date.now())
  const paid = state.orders.filter(
    (o) => o.payment === 'Paid' && o.status !== 'Cancelled',
  )
  const revenue = paid.reduce((acc, o) => acc + o.subtotal - o.discount, 0)
  const gross = paid.reduce(
    (acc, o) =>
      acc +
      o.subtotal -
      o.discount -
      o.items.reduce((sum, item) => sum + item.cost * item.quantity, 0),
    0,
  )
  const low = state.products.filter(
    (p) =>
      p.published &&
      p.variants.some((v) => v.stock > 0 && v.stock <= lowStockThreshold),
  )
  const totals = new Map<string, number>()
  for (const order of state.orders.filter((o) => o.status !== 'Cancelled'))
    for (const item of order.items)
      totals.set(item.name, (totals.get(item.name) ?? 0) + item.quantity)
  const best = Array.from(totals, ([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
  const series = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today - (6 - index) * 86400000)
    const day = date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Dhaka' })
    return {
      name: date.toLocaleDateString('en-BD', {
        month: 'short',
        day: 'numeric',
        timeZone: 'Asia/Dhaka',
      }),
      value: paid
        .filter(
          (o) =>
            new Date(o.date).toLocaleDateString('sv-SE', {
              timeZone: 'Asia/Dhaka',
            }) === day,
        )
        .reduce((acc, o) => acc + o.subtotal - o.discount, 0),
    }
  })
  const counts = statuses.map((name) => ({
    name,
    value: state.orders.filter((o) => o.status === name).length,
  }))
  const variants = state.products.flatMap((p) => p.variants)
  const stock = [
    {
      name: 'In stock',
      value: variants.filter((v) => v.stock > lowStockThreshold).length,
    },
    {
      name: 'Low',
      value: variants.filter((v) => v.stock > 0 && v.stock <= lowStockThreshold)
        .length,
    },
    { name: 'Out', value: variants.filter((v) => !v.stock).length },
  ]
  const kpis = [
    ['Total revenue', money(revenue)],
    ['Total orders', state.orders.length],
    ['Pending orders', counts[0].value],
    ['Delivered orders', counts[4].value],
    ['Cancelled orders', counts[5].value],
    ['Estimated gross profit', money(gross)],
    ['Low-stock products', low.length],
  ]
  return (
    <>
      <p className="a-intro">
        Revenue and gross profit use paid merchandise sales after discounts,
        excluding delivery fees.
      </p>
      <div className="a-kpis">
        {kpis.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="a-chartgrid">
        <section className="a-panel">
          <h2>Revenue over time</h2>
          <p>Last seven days · BDT</p>
          <div className="a-chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 280, height: 230 }}
            >
              <LineChart data={series}>
                <CartesianGrid vertical={false} stroke="#e5ded5" />
                <XAxis dataKey="name" minTickGap={16} tick={{ fontSize: 11 }} />
                <YAxis width={45} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => money(Number(value))} />
                <Line
                  dataKey="value"
                  name="Revenue"
                  stroke="#65765d"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <details>
            <summary>Revenue data</summary>
            <ul>
              {series.map((d) => (
                <li key={d.name}>
                  {d.name} · {money(d.value)}
                </li>
              ))}
            </ul>
          </details>
        </section>
        <section className="a-panel">
          <h2>Orders by status</h2>
          <div className="a-chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 280, height: 230 }}
            >
              <PieChart>
                <Pie
                  data={counts}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="43%"
                  outerRadius="72%"
                  isAnimationActive={false}
                >
                  {counts.map((d, i) => (
                    <Cell key={d.name} fill={accents[i]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="a-legend">
            {counts.map((d, i) => (
              <li key={d.name}>
                <span style={{ background: accents[i] }} />
                {d.name} {d.value}
              </li>
            ))}
          </ul>
        </section>
        <section className="a-panel">
          <h2>Best-selling products</h2>
          <div className="a-chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 280, height: 230 }}
            >
              <BarChart data={best}>
                <CartesianGrid vertical={false} stroke="#e5ded5" />
                <XAxis dataKey="name" hide />
                <YAxis allowDecimals={false} width={30} />
                <Tooltip />
                <Bar
                  dataKey="value"
                  name="Units ordered"
                  fill="#7f8874"
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ol className="a-ranked">
            {best.map((d) => (
              <li key={d.name}>
                {d.name} <strong>{d.value}</strong>
              </li>
            ))}
          </ol>
        </section>
        <section className="a-panel">
          <h2>Inventory status</h2>
          <p>Variant counts across the catalogue</p>
          <div className="a-chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 280, height: 230 }}
            >
              <BarChart data={stock}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} width={38} />
                <Tooltip />
                <Bar
                  dataKey="value"
                  name="Variants"
                  fill="#928675"
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="a-legend">
            {stock.map((d) => (
              <li key={d.name}>
                {d.name} {d.value}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="a-chartgrid">
        <section className="a-panel">
          <h2>Recent orders</h2>
          <OrderTable orders={state.orders.slice(0, 5)} select={undefined} />
          <Link href="/admin/orders">
            Manage orders <ArrowUpRight size={14} />
          </Link>
        </section>
        <section className="a-panel">
          <h2>Low-stock alerts</h2>
          <ul className="a-ranked">
            {low.slice(0, 5).map((p) => (
              <li key={p.id}>
                {p.name}{' '}
                <strong>
                  {
                    p.variants.filter(
                      (v) => v.stock > 0 && v.stock <= lowStockThreshold,
                    ).length
                  }{' '}
                  low
                </strong>
              </li>
            ))}
          </ul>
          {!low.length && <p>No low-stock products.</p>}
          <Link href="/admin/inventory">
            Review inventory <ArrowUpRight size={14} />
          </Link>
        </section>
      </div>
      <div className="a-actions">
        <Link className="a-button" href="/admin/products">
          Manage products
        </Link>
        <Link className="a-secondary" href="/admin/promotions">
          Manage promotions
        </Link>
      </div>
    </>
  )
}
function OrderTable({
  orders,
  select,
}: {
  orders: Order[]
  select?: (id: string) => void
}) {
  return (
    <div
      className="a-table"
      tabIndex={0}
      role="region"
      aria-label="Order table"
    >
      <table>
        <thead>
          <tr>
            {[
              'Reference',
              'Customer',
              'Date',
              'Status',
              'Payment',
              'Total',
            ].map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                {select ? (
                  <button className="a-link" onClick={() => select(o.id)}>
                    {o.id}
                  </button>
                ) : (
                  o.id
                )}
              </td>
              <td>{o.customer.name}</td>
              <td>{timestamp(o.date)}</td>
              <td>
                <span className="a-status">{o.status}</span>
              </td>
              <td>{o.payment}</td>
              <td>{money(o.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!orders.length && <p>No matching orders.</p>}
    </div>
  )
}
function DropColumn({
  status,
  children,
  move,
}: {
  status: Status
  children: ReactNode
  move: (id: string, status: Status) => void
}) {
  return (
    <section
      className="a-column"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        const id = event.dataTransfer.getData('application/x-bengalina-order')
        if (id) move(id, status)
      }}
    >
      <h2>{status}</h2>
      {children}
    </section>
  )
}
function DragCard({
  order,
  select,
}: {
  order: Order
  select: (id: string) => void
}) {
  return (
    <div className="a-order-card">
      <div>
        <button className="a-link" onClick={() => select(order.id)}>
          {order.id}
        </button>
        {!['Cancelled', 'Delivered'].includes(order.status) && (
          <span
            className="a-grip"
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData(
                'application/x-bengalina-order',
                order.id,
              )
              event.dataTransfer.effectAllowed = 'move'
            }}
            aria-hidden="true"
          >
            <GripVertical size={17} focusable={false} />
          </span>
        )}
      </div>
      <p>{order.customer.name}</p>
      <small>
        {timestamp(order.date)} ·{' '}
        {order.items.reduce((n, i) => n + i.quantity, 0)} items
      </small>
      <p>
        {money(order.total)} · {order.payment}
      </p>
    </div>
  )
}
function Orders() {
  const { state, moveOrder } = useDemo()
  const [kanban, setKanban] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [message, setMessage] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const orders = state.orders.filter((o) =>
    (o.id + ' ' + o.customer.name).toLowerCase().includes(query.toLowerCase()),
  )
  const order = state.orders.find((o) => o.id === selected)
  function select(id: string) {
    setSelected(id)
    dialog.current?.showModal()
  }
  function move(id: string, status: Status) {
    const current = state.orders.find((o) => o.id === id)
    if (!current || !canMove(current.status, status)) {
      setMessage(
        'Orders advance one step at a time. Delivered and cancelled orders are final.',
      )
      return
    }
    if (status === 'Cancelled' && !window.confirm('Cancel order ' + id + '?'))
      return
    moveOrder(id, status)
    setMessage(id + ' moved to ' + status + '.')
  }
  return (
    <section className="a-panel">
      <div className="a-tool">
        <label>
          Search orders{' '}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Reference or customer"
          />
        </label>
        <div className="a-actions">
          <button
            className="a-secondary"
            aria-pressed={!kanban}
            onClick={() => setKanban(false)}
          >
            Table
          </button>
          <button
            className="a-secondary"
            aria-pressed={kanban}
            onClick={() => setKanban(true)}
          >
            Kanban
          </button>
        </div>
      </div>
      <p role="status" className="a-feedback">
        {message}
      </p>
      {kanban ? (
        <>
          <p>
            Open an order to change its status, or drag its handle on desktop.
          </p>
          <p className="a-scroll-hint">
            Scroll horizontally to see more statuses.
          </p>
          <div
            className="a-board"
            role="region"
            aria-label="Order status board"
            tabIndex={0}
          >
            {statuses.map((status) => (
              <DropColumn key={status} status={status} move={move}>
                {orders
                  .filter((o) => o.status === status)
                  .map((o) => (
                    <DragCard key={o.id} order={o} select={select} />
                  ))}
              </DropColumn>
            ))}
          </div>
        </>
      ) : (
        <OrderTable orders={orders} select={select} />
      )}
      <dialog
        ref={dialog}
        className="a-dialog"
        aria-labelledby="order-details-title"
      >
        <form method="dialog">
          <button className="a-secondary">Close</button>
        </form>
        <h2 id="order-details-title">Order details</h2>
        {order && (
          <>
            <h3>{order.id}</h3>
            <p>
              {order.customer.name} · {order.customer.phone}{' '}
              {order.customer.email}
            </p>
            <p>
              {order.customer.address}, {order.customer.area},{' '}
              {order.customer.district}, {order.customer.division}
            </p>
            <p>
              {order.delivery} · {order.method} · {order.payment}
            </p>
            <ul className="a-ranked">
              {order.items.map((i) => (
                <li key={i.productId + i.variantId}>
                  {i.name} · {i.color} / {i.size} × {i.quantity}{' '}
                  <strong>{money(i.price * i.quantity)}</strong>
                </li>
              ))}
            </ul>
            <p>
              Subtotal {money(order.subtotal)} · Discount{' '}
              {money(order.discount)} · Delivery {money(order.fee)}
            </p>
            <strong>Total {money(order.total)}</strong>
            <label>
              Order status
              <select
                value={order.status}
                onChange={(e) => move(order.id, e.target.value as Status)}
              >
                {statuses.map((status) => (
                  <option
                    key={status}
                    disabled={
                      status !== order.status && !canMove(order.status, status)
                    }
                  >
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <h3>Status history</h3>
            <ol>
              {order.history.map((entry, index) => (
                <li key={index}>
                  {entry.status} · {timestamp(entry.date)}
                </li>
              ))}
            </ol>
          </>
        )}
      </dialog>
    </section>
  )
}
function Banners() {
  const { state, update } = useDemo()
  const [editing, setEditing] = useState<Banner | null>(null)
  const [message, setMessage] = useState('')
  const blank: Banner = {
    id: '',
    title: '',
    copy: '',
    image: '/images/campaign.webp',
    cta: 'Shop the collection',
    href: '/shop/all',
    active: true,
    starts: '',
    ends: '',
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    if (editing.starts && editing.ends && editing.starts > editing.ends) {
      setMessage('The end date must follow the start date.')
      return
    }
    if (!editing.href.startsWith('/') || editing.href.startsWith('//')) {
      setMessage('Use a storefront path beginning with a single slash.')
      return
    }
    const banner = { ...editing, id: editing.id || crypto.randomUUID() }
    update((s) => ({
      ...s,
      banners: editing.id
        ? s.banners.map((b) => (b.id === banner.id ? banner : b))
        : [...s.banners, banner],
    }))
    setEditing(null)
    setMessage('Campaign saved.')
  }
  return (
    <div className="a-chartgrid">
      <section className="a-panel">
        <div className="a-tool">
          <h2>Homepage campaigns</h2>
          <button className="a-button" onClick={() => setEditing(blank)}>
            Add campaign
          </button>
        </div>
        <ul className="a-ranked">
          {state.banners.map((b) => (
            <li key={b.id}>
              <span>
                {b.title} · {b.active ? 'Active' : 'Inactive'}
              </span>
              <button className="a-secondary" onClick={() => setEditing(b)}>
                Edit
              </button>
            </li>
          ))}
        </ul>
        <p className="a-feedback" role="status">
          {message}
        </p>
        {editing && (
          <form className="a-form" onSubmit={save}>
            <h3>{editing.id ? 'Edit campaign' : 'New campaign'}</h3>
            <div className="a-fields">
              {(
                [
                  'title',
                  'copy',
                  'image',
                  'cta',
                  'href',
                  'starts',
                  'ends',
                ] as const
              ).map((key) => (
                <label key={key}>
                  {
                    {
                      title: 'Title',
                      copy: 'Supporting copy',
                      image: 'Image path',
                      cta: 'Button label',
                      href: 'Storefront link',
                      starts: 'Start date',
                      ends: 'End date',
                    }[key]
                  }
                  <input
                    type={key === 'starts' || key === 'ends' ? 'date' : 'text'}
                    required={key !== 'starts' && key !== 'ends'}
                    value={editing[key]}
                    onChange={(e) =>
                      setEditing({ ...editing, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <label>
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) =>
                  setEditing({ ...editing, active: e.target.checked })
                }
              />{' '}
              Active
            </label>
            <div className="a-actions">
              <button className="a-button">Save campaign</button>
              <button
                className="a-secondary"
                type="button"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
      <section className="a-panel">
        <h2>Announcement bar</h2>
        <Announcement key={state.announcement} />
      </section>
    </div>
  )
}
function Announcement() {
  const { state, update } = useDemo()
  const [message, setMessage] = useState('')
  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault()
        const announcement = String(
          new FormData(e.currentTarget).get('announcement') ?? '',
        )
        update((s) => ({ ...s, announcement }))
        setMessage('Announcement saved.')
      }}
    >
      <label>
        Announcement text
        <input name="announcement" defaultValue={state.announcement} />
      </label>
      <button className="a-button">Save announcement</button>
      <p role="status">{message}</p>
    </form>
  )
}
function AdminSettings() {
  const { state, update, reset } = useDemo()
  const [message, setMessage] = useState('')
  return (
    <div className="a-chartgrid">
      <section className="a-panel">
        <h2>Coupon popup</h2>
        <form
          key={JSON.stringify(state.popup)}
          className="a-form"
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            update((s) => ({
              ...s,
              popup: {
                active: f.has('active'),
                delay: Number(f.get('delay')) * 1000,
                title: String(f.get('title')),
                copy: String(f.get('copy')),
                code: String(f.get('code')),
              },
            }))
            setMessage('Popup settings saved.')
          }}
        >
          <label>
            <input
              type="checkbox"
              name="active"
              defaultChecked={state.popup.active}
            />{' '}
            Show coupon popup
          </label>
          <div className="a-fields">
            <label>
              Title
              <input name="title" required defaultValue={state.popup.title} />
            </label>
            <label>
              Delay in seconds
              <input
                type="number"
                name="delay"
                min="0"
                max="600"
                required
                defaultValue={state.popup.delay / 1000}
              />
            </label>
            <label>
              Supporting copy
              <input name="copy" required defaultValue={state.popup.copy} />
            </label>
            <label>
              Coupon code
              <select name="code" defaultValue={state.popup.code}>
                {state.coupons.map((c) => (
                  <option key={c.code}>{c.code}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="a-button">Save popup</button>
        </form>
      </section>
      <section className="a-panel">
        <h2>Reset sample data</h2>
        <p>
          Restore the original catalogue, inventory, campaigns, coupons and demo
          orders. This also clears the shopping bag and wishlist in this
          browser.
        </p>
        <button
          className="a-secondary"
          onClick={() => {
            if (
              window.confirm('Reset all Bengalina demo data in this browser?')
            ) {
              reset()
              setMessage('Demo data reset.')
            }
          }}
        >
          Reset demo
        </button>
      </section>
      <p className="a-feedback" role="status">
        {message}
      </p>
    </div>
  )
}

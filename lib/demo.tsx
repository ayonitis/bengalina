'use client'
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { seed } from './seed'
import { isSavedState } from './storage'
import {
  canMove,
  cartItems,
  couponQuote,
  deliveryFee,
  normalizePhone,
  type Customer,
  type Delivery,
  type Method,
  type State,
  type Product,
  type Status,
  type Order,
} from './model'
const storageKey = 'bengalina-demo-v1'
const emptyStore: State = { ...seed, products: [], cart: [], wishlist: [], orders: [] }
function readState(key: string, initial: State): State {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(key) ?? 'null',
    )
    return isSavedState(saved) ? saved : initial
  } catch {
    return initial
  }
}
type Demo = {
  postgresCatalogue: boolean
  state: State
  ready: boolean
  storageError: boolean
  update: (change: (state: State) => State) => void
  reset: () => void
  addCart: (
    productId: string,
    variantId: string,
    quantity: number,
  ) => string | null
  setCart: (
    productId: string,
    variantId: string,
    quantity: number,
  ) => string | null
  toggleWishlist: (id: string) => void
  placeOrder: (
    customer: Customer,
    method: Method,
    coupon: string,
    delivery: Delivery,
  ) => { error: string } | { order: Order }
  moveOrder: (id: string, status: Status) => void
}
const Context = createContext<Demo | null>(null)
export function useDemo() {
  const context = useContext(Context)
  if (!context) throw new Error('Demo provider is missing')
  return context
}
export function DemoProvider({ children, catalogue }: { children: ReactNode; catalogue?: Product[] }) {
  const key = catalogue ? 'bengalina-postgres-store-v1' : storageKey
  const initial = catalogue ? emptyStore : seed
  const [state, setState] = useState(initial)
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const current = useRef(initial)
  function withCatalogue(saved: State): State {
    if (!catalogue) return saved
    const categories: State['categories'] = { Men: [], Women: [], Accessories: [] }
    for (const product of catalogue) {
      if (!categories[product.department].includes(product.category)) categories[product.department].push(product.category)
    }
    return { ...saved, products: catalogue, categories }
  }
  useEffect(() => {
    const restored = readState(key, initial)
    current.current = restored
    // Hydrate browser storage after the server-rendered first frame.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(restored)
    setReady(true)
  }, [key, initial])
  function update(change: (state: State) => State) {
    const changed = change(withCatalogue(current.current))
    const next = {
      ...changed,
      products: catalogue ? [] : changed.products,
      cart: changed.cart.filter((line) =>
        changed.products.some(
          (product) =>
            product.id === line.productId &&
            product.published &&
            product.variants.some((variant) => variant.id === line.variantId),
        ),
      ),
    }
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
    current.current = next
    setState(next)
  }
  function setCart(productId: string, variantId: string, quantity: number) {
    const existing = withCatalogue(current.current)
    const product = existing.products.find(
      (p) => p.id === productId && p.published,
    )
    const variant = product?.variants.find((v) => v.id === variantId)
    if (!Number.isInteger(quantity) || quantity < 0)
      return 'Choose a valid quantity.'
    if (quantity && (!variant || quantity > variant.stock))
      return 'The selected quantity is unavailable.'
    update((s) => ({
      ...s,
      cart: [
        ...s.cart.filter(
          (line) =>
            line.productId !== productId || line.variantId !== variantId,
        ),
        ...(quantity ? [{ productId, variantId, quantity }] : []),
      ],
    }))
    return null
  }
  function addCart(productId: string, variantId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity <= 0)
      return 'Choose a valid quantity.'
    const existing = current.current.cart.find(
      (l) => l.productId === productId && l.variantId === variantId,
    )
    return setCart(productId, variantId, (existing?.quantity ?? 0) + quantity)
  }
  function toggleWishlist(id: string) {
    update((s) => ({
      ...s,
      wishlist: s.wishlist.includes(id)
        ? s.wishlist.filter((entry) => entry !== id)
        : [...s.wishlist, id],
    }))
  }
  function placeOrder(
    customer: Customer,
    method: Method,
    coupon: string,
    delivery: Delivery,
  ): { error: string } | { order: Order } {
    const s = withCatalogue(current.current)
    if (!/^01\d{9}$/.test(normalizePhone(customer.phone)))
      return { error: 'Enter a valid Bangladesh mobile number.' }
    if (
      [
        customer.name,
        customer.division,
        customer.district,
        customer.area,
        customer.address,
      ].some((value) => !value.trim())
    )
      return { error: 'Complete the delivery details.' }
    const items = cartItems(s)
    if (
      !items.length ||
      items.length !== s.cart.length ||
      items.some(
        (i) =>
          i.quantity < 1 ||
          i.quantity >
            (s.products
              .find((p) => p.id === i.productId)
              ?.variants.find((v) => v.id === i.variantId)?.stock ?? 0),
      )
    )
      return {
        error: 'Review the bag. Stock has changed for one or more items.',
      }
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    )
    const baseFee = deliveryFee(subtotal, delivery, customer.district)
    const quote = couponQuote(s, coupon, subtotal, baseFee, customer.phone)
    if (quote.error) return { error: quote.error }
    const date = new Date().toISOString()
    const fee = baseFee - quote.shippingDiscount
    const order: Order = {
      id: 'BG-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      customer,
      method,
      delivery,
      status: 'Pending',
      payment: method === 'Cash on delivery' ? 'Awaiting payment' : 'Paid',
      date,
      items,
      subtotal,
      discount: quote.discount,
      fee,
      total: subtotal - quote.discount + fee,
      coupon: coupon.trim().toUpperCase(),
      history: [{ status: 'Pending', date }],
    }
    update((value) => ({
      ...value,
      orders: [order, ...value.orders],
      cart: [],
      products: value.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => ({
          ...v,
          stock:
            v.stock -
            (items.find((i) => i.productId === p.id && i.variantId === v.id)
              ?.quantity ?? 0),
        })),
      })),
    }))
    return { order }
  }
  function moveOrder(id: string, status: Status) {
    const order = current.current.orders.find((item) => item.id === id)
    if (!order || !canMove(order.status, status)) return
    const date = new Date().toISOString()
    update((s) => ({
      ...s,
      orders: s.orders.map((o) =>
        o.id !== id
          ? o
          : {
              ...o,
              status,
              payment: status === 'Delivered' ? 'Paid' : o.payment,
              history: [...o.history, { status, date }],
            },
      ),
      products:
        status !== 'Cancelled'
          ? s.products
          : s.products.map((p) => ({
              ...p,
              variants: p.variants.map((v) => ({
                ...v,
                stock:
                  v.stock +
                  (id.startsWith('BG-DEMO-')
                    ? 0
                    : (order.items.find(
                        (i) => i.productId === p.id && i.variantId === v.id,
                      )?.quantity ?? 0)),
              })),
            })),
    }))
  }
  return (
    <Context.Provider
      value={{
        state: withCatalogue(state),
        postgresCatalogue: catalogue !== undefined,
        ready,
        storageError,
        update,
        reset: () => {
          try {
            localStorage.removeItem('bengalina-popup-dismissed')
          } catch {}
          update(() => seed)
        },
        addCart,
        setCart,
        toggleWishlist,
        placeOrder,
        moveOrder,
      }}
    >
      {children}
    </Context.Provider>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { orderActions, type AdminOrder, type AdminOrderAction } from '../lib/admin-order'
import { money } from '../lib/model'

const labels: Record<AdminOrderAction, string> = {
  Confirmed: 'Confirm COD', Processing: 'Mark processing', Shipped: 'Mark shipped',
  Delivered: 'Mark delivered', Cancelled: 'Cancel order',
}

async function request(init?: RequestInit) {
  const response = await fetch('/api/admin/orders', { ...init, cache: 'no-store' })
  const data = await response.json()
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Order operations are unavailable.')
  return data
}

export default function AdminLiveOrders() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    request({ signal: controller.signal }).then(data => setOrders(data.orders)).catch(error => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])

  async function transition(reference: string, action: AdminOrderAction) {
    if (busy || (action === 'Cancelled' && !window.confirm('Cancel this order and release its reserved stock?'))) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await request({
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, action }),
      })
      setNotice(reference + ' · ' + result.status)
      setOrders((await request()).orders)
    } catch (error) {
      // Never leave stale actions available after a failed privilege check or write.
      setOrders(null)
      setError(error instanceof Error ? error.message : 'Order operations are unavailable.')
    } finally { setBusy(false) }
  }

  return <main className="a-content">
    <section className="a-panel">
      <h1>Orders</h1>
      {error && <p role="alert">{error} Refresh to check again.</p>}
      {notice && <p role="status">{notice}</p>}
      {!orders && !error && <p role="status">Checking owner access…</p>}
      {orders?.length === 0 && <p>No orders found.</p>}
      {!!orders?.length && <div className="a-table" tabIndex={0} role="region" aria-label="Order table"><table>
        <thead><tr><th>Reference</th><th>Status</th><th>Total</th><th>Actions</th></tr></thead>
        <tbody>{orders.map(order => <tr key={order.reference}>
          <td>{order.reference}</td><td>{order.status}</td><td>{money(order.total)}</td>
          <td>{orderActions(order.status).map(action => <button type="button" key={action}
            className="a-button" disabled={busy} onClick={() => void transition(order.reference, action)}>
            {labels[action]}
          </button>)}</td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  </main>
}

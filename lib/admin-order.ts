export type AdminOrderAction = 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
export type AdminOrder = { reference: string; status: string; createdAt: string; total: number }

export function orderActions(status: string): AdminOrderAction[] {
  switch (status) {
    case 'Pending': return ['Confirmed', 'Cancelled']
    case 'Confirmed': return ['Processing', 'Cancelled']
    case 'Processing': return ['Shipped', 'Cancelled']
    case 'Shipped': return ['Delivered']
    default: return []
  }
}

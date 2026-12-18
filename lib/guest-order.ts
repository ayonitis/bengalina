export type GuestReceipt = {
  reference: string
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Processing' | 'Cancelled' | 'Expired'
  createdAt: string
  expiresAt: string
  updatedAt: string
  subtotal: number
  fee: number
  total: number
  delivery: 'Standard' | 'Express'
  items: { name: string; color: string; size: string; quantity: number; price: number; image: string }[]
}

export const districtMap: Record<string, string[]> = {
  Barishal: ['Barishal', 'Bhola', 'Patuakhali'],
  Chattogram: ['Chattogram', 'Cox’s Bazar', 'Cumilla', 'Feni', 'Noakhali'],
  Dhaka: ['Dhaka', 'Gazipur', 'Manikganj', 'Narayanganj', 'Tangail'],
  Khulna: ['Jashore', 'Khulna', 'Satkhira'],
  Mymensingh: ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur'],
  Rajshahi: ['Bogura', 'Pabna', 'Rajshahi', 'Sirajganj'],
  Rangpur: ['Dinajpur', 'Gaibandha', 'Rangpur', 'Thakurgaon'],
  Sylhet: ['Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet'],
}

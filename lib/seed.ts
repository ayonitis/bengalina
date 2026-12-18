import type { Department, Product, State, Status, Order } from './model'
const categories = {
  Men: [
    'T-shirts',
    'Polo shirts',
    'Casual shirts',
    'Formal shirts',
    'Jeans',
    'Trousers and chinos',
    'Hoodies and sweatshirts',
    'Jackets and outerwear',
    'Caps',
  ],
  Women: [
    'T-shirts',
    'Tops',
    'Casual shirts',
    'Blouses',
    'Jeans',
    'Trousers',
    'Dresses',
    'Hoodies and sweatshirts',
    'Jackets and outerwear',
  ],
  Accessories: ['Caps', 'Bags', 'Belts', 'Wallets', 'Other accessories'],
}
const catalogue: Record<Department, [string, number, number][]> = {
  Men: [
    ['The Everyday Tee', 0, 590],
    ['Olive Jersey Crew', 0, 650],
    ['Piqué Weekend Polo', 1, 790],
    ['Sunwashed Linen Shirt', 2, 1190],
    ['The Office Oxford', 3, 1090],
    ['Straight Indigo Jean', 4, 1590],
    ['Relaxed Sand Chino', 5, 1390],
    ['Loopback Hoodie', 6, 1290],
    ['Olive Utility Jacket', 7, 1790],
    ['Field Cotton Cap', 8, 490],
    ['Midnight Polo', 1, 820],
    ['Striped Poplin Shirt', 2, 1050],
  ],
  Women: [
    ['The Soft Cotton Tee', 0, 550],
    ['Ribbed Studio Tank', 1, 490],
    ['Blue Stripe Poplin', 2, 980],
    ['Linen Day Blouse', 3, 1150],
    ['High Rise Straight Jean', 4, 1550],
    ['Pleat Front Trouser', 5, 1290],
    ['After Hours Midi', 6, 1490],
    ['Oat Cotton Sweatshirt', 7, 1190],
    ['Olive Studio Jacket', 8, 1690],
    ['Fine Cotton Crew', 0, 590],
    ['Ivory Shift Dress', 6, 1590],
    ['Olive Day Trouser', 5, 1190],
  ],
  Accessories: [
    ['Everyday Canvas Cap', 0, 450],
    ['Market Canvas Tote', 1, 690],
    ['Tan Leather Belt', 2, 690],
    ['Fold Leather Wallet', 3, 790],
    ['Ribbed Cotton Socks', 4, 290],
    ['Studio Crossbody', 1, 950],
  ],
}
export const products: Product[] = Object.entries(catalogue).flatMap(
  ([department, rows]) =>
    rows.map(([name, category, price], index) => {
      const offset = department === 'Men' ? 0 : department === 'Women' ? 12 : 24
      const number = offset + index + 1
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      const accessory = department === 'Accessories' || name.endsWith('Cap')
      const variants = [
        ['Sand', '#c1ae96'],
        ['Charcoal', '#343430'],
      ].flatMap(([color, colorHex], colorIndex) =>
        (accessory ? ['One size'] : ['S', 'M', 'L', 'XL']).map(
          (size, sizeIndex) => ({
            id:
              color.toLowerCase() + '-' + size.toLowerCase().replace(' ', '-'),
            sku: 'BG-' + number + '-' + color[0] + size,
            color,
            colorHex,
            size,
            stock:
              colorIndex && size === 'L'
                ? 0
                : ((number + sizeIndex * 3) % 18) + 1,
          }),
        ),
      )
      const image = '/images/product-' + number + '.webp'
      return {
        id,
        name,
        department: department as Department,
        category: categories[department as Department][category],
        description:
          'An easy piece for the rhythm of everyday life. Clean lines and textured finishes make it a natural part of a considered wardrobe.',
        material: name.includes('Leather')
          ? 'Smooth leather'
          : name.includes('Linen')
            ? 'Linen and cotton blend'
            : 'Cotton-rich fabric',
        fit: accessory ? 'One size' : index % 3 === 0 ? 'Relaxed' : 'Regular',
        care: name.includes('Leather')
          ? 'Wipe clean with a dry cloth.'
          : 'Wash cool with similar colours and line dry in shade.',
        price,
        cost: Math.round(price * 0.54),
        salePrice: index % 5 === 4 ? price - 150 : null,
        image,
        images: [image, '/images/detail-' + number + '.webp'],
        variants,
        newArrival: index < 4,
        bestSeller: index % 3 === 0,
        published: true,
      }
    }),
)
const orders: Order[] = Array.from({ length: 18 }, (_, index) => {
  const product = products[index % products.length]
  const variant = product.variants[0]
  const quantity = (index % 3) + 1
  const status: Status = (
    [
      'Delivered',
      'Delivered',
      'Confirmed',
      'Processing',
      'Pending',
      'Shipped',
      'Cancelled',
    ] as const
  )[index % 7]
  const date = new Date(Date.now() - index * 86400000).toISOString()
  const subtotal = product.price * quantity
  return {
    id: 'BG-DEMO-' + String(1001 + index),
    customer: {
      name: ['Nadia Rahman', 'Arif Hasan', 'Sadia Ahmed', 'Tanvir Hossain'][
        index % 4
      ],
      phone: '01000000000',
      email: '',
      division: 'Dhaka',
      district: 'Dhaka',
      area: 'Dhanmondi',
      address: 'Demo address',
    },
    method: 'Cash on delivery',
    delivery: 'Standard',
    status,
    payment: status === 'Delivered' ? 'Paid' : 'Awaiting payment',
    date,
    items: [
      {
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        image: product.image,
        color: variant.color,
        size: variant.size,
        quantity,
        price: product.price,
        cost: product.cost,
      },
    ],
    subtotal,
    discount: 0,
    fee: 80,
    total: subtotal + 80,
    coupon: '',
    history:
      status === 'Pending'
        ? [{ status, date }]
        : [
            { status: 'Pending', date },
            { status, date },
          ],
  }
})
export const seed: State = {
  products,
  categories,
  orders,
  cart: [],
  wishlist: [],
  announcement: 'Complimentary delivery on orders above ৳3,000',
  coupons: [
    {
      code: 'WELCOME10',
      kind: 'percent',
      value: 10,
      minimum: 0,
      expiresAt: '',
      usageLimit: 100,
      firstOrderOnly: true,
      active: true,
    },
    {
      code: 'BENGALINA15',
      kind: 'percent',
      value: 15,
      minimum: 1500,
      expiresAt: '',
      usageLimit: 75,
      firstOrderOnly: false,
      active: true,
    },
    {
      code: 'FREESHIP',
      kind: 'shipping',
      value: 0,
      minimum: 900,
      expiresAt: '',
      usageLimit: 100,
      firstOrderOnly: false,
      active: true,
    },
  ],
  banners: [
    {
      id: 'hero',
      title: 'Everyday, Elevated.',
      copy: 'Quietly considered essentials for the way you live and dress.',
      image: '/images/hero.webp',
      cta: 'Explore the collection',
      href: '/shop/new-arrivals',
      active: true,
      starts: '',
      ends: '',
    },
    {
      id: '01',
      title: 'A quieter kind of statement.',
      copy: 'Easy layers, familiar shapes and a palette made to live in.',
      image: '/images/campaign.webp',
      cta: 'Explore new arrivals',
      href: '/shop/new-arrivals',
      active: true,
      starts: '',
      ends: '',
    },
    {
      id: '02',
      title: 'The pieces you come back to.',
      copy: 'Soft textures and easy shapes for every day of the week.',
      image: '/images/men.webp',
      cta: 'Shop best sellers',
      href: '/shop/best-sellers',
      active: true,
      starts: '',
      ends: '',
    },
  ],
  popup: {
    active: true,
    delay: 18000,
    title: 'A little something for you',
    copy: 'Enjoy 10% off your first order.',
    code: 'WELCOME10',
  },
}

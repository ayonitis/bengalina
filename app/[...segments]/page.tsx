import Storefront from '../storefront'
export default async function ShopPage({
  params,
}: {
  params: Promise<{ segments: string[] }>
}) {
  return <Storefront segments={(await params).segments} />
}

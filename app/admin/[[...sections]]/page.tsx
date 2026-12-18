import Admin from '../../../components/admin'
import AdminLiveOrders from '../../../components/admin-live-orders'
export default async function AdminPage({
  params,
}: {
  params: Promise<{ sections?: string[] }>
}) {
  const section = (await params).sections?.[0] ?? 'overview'
  if (section === 'orders' && process.env.BENGALINA_CATALOGUE_SOURCE === 'postgres') {
    return <AdminLiveOrders />
  }
  return <Admin section={section} />
}

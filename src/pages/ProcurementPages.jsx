// Procurement dashboard, and the module's pages for Section.jsx.
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { useApi } from '../live/useLive.js'
import { short } from '../lib/format.js'
import { ListState } from '../components/ListPage.jsx'
import { Scope } from './procurement/kit.jsx'

export { ProcVendors, ProcFabricators } from './procurement/Vendors.jsx'
export { ProcProjects } from './procurement/Projects.jsx'
export { ProcPurchaseOrders } from './procurement/Orders.jsx'
export { ProcMaterialRequests, ProcSalesHandovers } from './procurement/Requests.jsx'
export { ProcDeliveryChallan } from './procurement/Challans.jsx'
export { ProcPaymentProgress } from './procurement/Payments.jsx'

const sections = (d) => [
  { title: 'Purchase Orders', cards: [
    ['Total POs', d.purchaseOrders.count, 'All purchase orders', 'receipt', 'c-accent', 'purchase-orders'],
    ['Total PO Value', short(d.purchaseOrders.totalValue), 'Combined order value (incl. GST)', 'money', 'c-accent', 'purchase-orders'],
  ] },
  d.clientPayments && { title: 'Client Payments', cards: [
    ['Total Order Value', short(d.clientPayments.totalOrderValue), 'Client order value', 'receipt', 'c-accent', 'payment-progress'],
    ['Received from Clients', short(d.clientPayments.received), 'Collected to date', 'hand', 'c-ok', 'payment-progress'],
    ['Client Outstanding', short(d.clientPayments.outstanding), 'Still to receive', 'money', 'c-warn', 'payment-progress'],
  ] },
  d.vendorPayments && { title: 'Vendor Payments', cards: [
    ['Total Paid', short(d.vendorPayments.totalPaid), 'Paid to vendors', 'wallet', 'c-ok', 'payment-progress?tab=vendor'],
    ['Outstanding', short(d.vendorPayments.outstanding), 'Still to pay', 'money', 'c-warn', 'payment-progress?tab=vendor'],
    ['Overdue Amount', short(d.vendorPayments.overdue), 'Delivery or payment overdue', 'alert', 'c-bad', 'purchase-orders?filter=overdue'],
    ['Payments Recorded', d.vendorPayments.records, 'Ledger entries', 'clock', 'c-accent', 'payment-progress?tab=vendor'],
  ] },
  { title: 'Vendors', cards: [
    ['Total Vendors', d.vendors.total, 'Supplier master', 'vendor', 'c-accent', 'vendors'],
    ['Active Vendors', d.vendors.active, 'Currently active', 'checkcircle', 'c-ok', 'vendors'],
  ] },
  { title: 'Fabricators', cards: [
    ['Total Fabricators', d.fabricators.total, 'Fabricator master', 'wrench', 'c-accent', 'fabricators'],
    ['Active Fabricators', d.fabricators.active, 'Currently active', 'checkcircle', 'c-ok', 'fabricators'],
  ] },
  { title: 'Projects', cards: [
    ['Total Projects', d.projects.total, 'All projects', 'build', 'c-accent', 'projects'],
    ['Ongoing Projects', d.projects.ongoing, 'In progress', 'checkcircle', 'c-ok', 'projects'],
    ['Total Budget', short(d.projects.budget), 'Allocated across projects', 'money', 'c-mute', 'projects'],
  ] },
].filter(Boolean)

export default function ProcurementDashboard() {
  const nav = useNavigate(), { data, loading, error, reload } = useApi('/procurement/dashboard', (r) => r)
  if (!data) return <ListState loading={loading} error={error} onRetry={reload} text="No figures yet." />
  return (
    <Scope>
      {sections(data).map((sec) => (
        <div className="dsec" key={sec.title}>
          <div className="dsec-h"><span className="dsec-bar" />{sec.title}</div>
          <div className="dgrid">
            {sec.cards.map(([l, v, sub, ic, c, to]) => (
              <div key={l} className={`dcard ${c}`} role="button" tabIndex={0} onClick={() => nav(`/procurement/${to}`)} onKeyDown={(e) => { if (e.key === 'Enter') nav(`/procurement/${to}`) }}>
                <div className="dc-top"><span className="dc-l">{l}</span><span className="dc-ic"><Icon name={ic} size={18} /></span></div>
                <div className="dc-v">{v}</div>
                <div className="dc-sub">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </Scope>
  )
}

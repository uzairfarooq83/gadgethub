const MAP = {
  Pending: 'bg-amber-100 text-amber-800', Confirmed: 'bg-blue-100 text-blue-800', Processing: 'bg-indigo-100 text-indigo-800',
  Shipped: 'bg-cyan-100 text-cyan-800', Delivered: 'bg-green-100 text-green-800', Cancelled: 'bg-gray-200 text-gray-700',
  'Awaiting Verification': 'bg-orange-100 text-orange-800', Paid: 'bg-green-100 text-green-800', Rejected: 'bg-red-100 text-red-700', Refunded: 'bg-purple-100 text-purple-800',
  active: 'bg-green-100 text-green-800', scheduled: 'bg-blue-100 text-blue-800', expired: 'bg-gray-200 text-gray-700', disabled: 'bg-red-100 text-red-700',
  Active: 'bg-green-100 text-green-800', Inactive: 'bg-gray-200 text-gray-700',
};
export default function StatusBadge({ status }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${MAP[status] || 'bg-gray-100 text-gray-700'}`}>{status}</span>;
}

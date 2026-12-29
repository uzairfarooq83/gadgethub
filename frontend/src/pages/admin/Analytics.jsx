import { ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, Panel } from '../../components/admin/AdminUI';
import { PageLoader, ErrorState } from '../../components/common/Feedback';
import { pkr } from '../../utils/format';

const COLORS = ['#1677FF', '#42A5FF', '#0B1428', '#6366F1', '#14B8A6', '#F59E0B', '#EF4444', '#8B5CF6', '#10B981', '#64748B', '#EC4899', '#84CC16'];
const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : n);
const Empty = () => <p className="flex h-64 items-center justify-center text-sm text-gray-500">No data yet. Charts fill in as orders come in.</p>;

export default function Analytics() {
  useTitle('Analytics');
  const { data, loading, error, reload } = useFetch('/admin/analytics');
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const hasRev = data.monthly.some((m) => m.revenue > 0 || m.orders > 0);
  const hasDaily = data.daily.some((d) => d.sales > 0);
  return (
    <>
      <PageHeader title="Analytics" subtitle="Revenue counts paid, non-cancelled orders. Order counts include all non-cancelled orders." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Monthly revenue (last 12 months)">{hasRev ? <ResponsiveContainer width="100%" height={280}><BarChart data={data.monthly}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" fontSize={12} /><YAxis tickFormatter={short} fontSize={12} /><Tooltip formatter={(v) => pkr(v)} /><Bar dataKey="revenue" name="Revenue" fill="#1677FF" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer> : <Empty />}</Panel>
        <Panel title="Monthly orders">{hasRev ? <ResponsiveContainer width="100%" height={280}><LineChart data={data.monthly}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Line type="monotone" dataKey="orders" name="Orders" stroke="#0B1428" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer> : <Empty />}</Panel>
        <Panel title="Sales performance (last 30 days)" className="xl:col-span-2">{hasDaily ? <ResponsiveContainer width="100%" height={280}><AreaChart data={data.daily}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" fontSize={12} interval={3} /><YAxis tickFormatter={short} fontSize={12} /><Tooltip formatter={(v, n) => (n === 'Sales' ? pkr(v) : v)} /><Legend /><Area type="monotone" dataKey="sales" name="Sales" stroke="#1677FF" fill="#1677FF" fillOpacity={0.15} strokeWidth={2} /></AreaChart></ResponsiveContainer> : <Empty />}</Panel>
        <Panel title="Best-selling products (units)">{data.bestSellers.length ? <ResponsiveContainer width="100%" height={Math.max(260, data.bestSellers.length * 38)}><BarChart data={data.bestSellers} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} fontSize={12} /><YAxis type="category" dataKey="name" width={150} fontSize={12} /><Tooltip /><Bar dataKey="quantity" name="Units sold" fill="#42A5FF" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer> : <Empty />}</Panel>
        <Panel title="Products by category">{data.categories.length ? <ResponsiveContainer width="100%" height={300}><PieChart><Pie data={data.categories} dataKey="value" nameKey="name" innerRadius={55} outerRadius={105} paddingAngle={2}>{data.categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer> : <Empty />}</Panel>
      </div>
    </>
  );
}

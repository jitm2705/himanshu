import { useMemo, useState } from 'react';
import { Download, Package, Layers, Users, ClipboardList, CalendarRange } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, Chips, Empty } from '../components/ui';
import { BarChart } from '../components/charts';
import { todayISO, addDays, downloadCsv, num, compact, fmtDate } from '../utils';

const REPORTS = [
  { id: 'product', label: 'Sales by product', icon: Package },
  { id: 'category', label: 'Sales by category', icon: Layers },
  { id: 'type', label: 'Sales by customer type', icon: Users },
  { id: 'status', label: 'Orders by status', icon: ClipboardList },
  { id: 'month', label: 'Monthly revenue', icon: CalendarRange },
];
const PERIODS = { 30: 'Last 30 days', 90: 'Last 90 days', all: 'All time' };

export default function Reports() {
  const { state, money, toast } = useStore();
  const [report, setReport] = useState('product');
  const [period, setPeriod] = useState('90');

  const rows = useMemo(() => {
    const from = period === 'all' ? '0000' : addDays(todayISO(), -(Number(period) - 1));
    const orders = state.orders.filter((o) => o.date >= from);
    const prod = Object.fromEntries(state.products.map((p) => [p.id, p]));
    const cust = Object.fromEntries(state.customers.map((c) => [c.id, c]));
    const keyOf = {
      product: (o) => prod[o.productId]?.name || 'Deleted product',
      category: (o) => prod[o.productId]?.category || 'Unknown',
      type: (o) => cust[o.customerId]?.type || 'Unknown',
      status: (o) => o.status,
      month: (o) => o.date.slice(0, 7),
    }[report];
    const groups = {};
    orders.forEach((o) => {
      const k = keyOf(o);
      groups[k] ??= { label: k, orders: 0, units: 0, revenue: 0 };
      groups[k].orders++;
      groups[k].units += o.qty;
      if (o.status !== 'Cancelled' || report === 'status') groups[k].revenue += o.total;
    });
    const list = Object.values(groups);
    if (report === 'month') {
      list.sort((a, b) => a.label.localeCompare(b.label));
      list.forEach((g) => { g.label = fmtDate(g.label + '-01', { month: 'short', year: 'numeric' }); });
    } else list.sort((a, b) => b.revenue - a.revenue);
    return list;
  }, [state.orders, state.products, state.customers, report, period]);

  const totals = rows.reduce((t, r) => ({ orders: t.orders + r.orders, units: t.units + r.units, revenue: t.revenue + r.revenue }), { orders: 0, units: 0, revenue: 0 });
  const current = REPORTS.find((r) => r.id === report);

  const download = () => {
    downloadCsv(`${current.label.toLowerCase().replace(/\s+/g, '-')}_${period}.csv`, [
      [current.label, 'Orders', 'Units', 'Revenue'],
      ...rows.map((r) => [r.label, r.orders, r.units, r.revenue]),
      ['Total', totals.orders, totals.units, totals.revenue],
    ]);
    toast(`${current.label} report downloaded`);
  };

  return (
    <>
      <PageHead title="Reports" sub="Built from your real orders. Pick a report and download it as CSV.">
        <button className="btn-primary" onClick={download} disabled={!rows.length}><Download size={15} /> Download CSV</button>
      </PageHead>

      <div className="report-picker">
        {REPORTS.map((r) => {
          const Icon = r.icon;
          return (
            <button key={r.id} className={`card report-card ${report === r.id ? 'active' : ''}`} onClick={() => setReport(r.id)}>
              <Icon size={18} /><span>{r.label}</span>
            </button>
          );
        })}
      </div>

      <div className="card">
        <div className="toolbar">
          <h3>{current.label}</h3>
          <Chips value={period} onChange={setPeriod} options={Object.entries(PERIODS).map(([v, l]) => ({ value: v, label: l }))} />
        </div>
        {rows.length === 0 ? <Empty title="No orders in this period" /> : (
          <>
            <BarChart data={rows.slice(0, 12).map((r) => ({ label: r.label.length > 12 ? r.label.slice(0, 11) + '…' : r.label, value: r.revenue }))} format={compact} height={200} />
            <div className="table-wrap" style={{ marginTop: 16 }}>
              <table className="table">
                <thead><tr><th>{current.label.replace(/^(Sales|Orders) by /, '').replace(/^\w/, (c) => c.toUpperCase())}</th><th className="num">Orders</th><th className="num">Units</th><th className="num">Revenue</th><th className="num">Share</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label}>
                      <td>{r.label}</td><td className="num">{num(r.orders)}</td><td className="num">{num(r.units)}</td>
                      <td className="num">{money(r.revenue)}</td>
                      <td className="num">{totals.revenue ? Math.round((r.revenue / totals.revenue) * 100) : 0}%</td>
                    </tr>
                  ))}
                  <tr className="total-row"><td>Total</td><td className="num">{num(totals.orders)}</td><td className="num">{num(totals.units)}</td><td className="num">{money(totals.revenue)}</td><td className="num">100%</td></tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}

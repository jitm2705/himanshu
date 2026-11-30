import { useMemo, useState } from 'react';
import { useStore } from '../store-context';
import { go } from '../route';
import { PageHead, Chips, Tile } from '../components/ui';
import { LineChart, BarChart, Donut } from '../components/charts';
import { todayISO, addDays, fmtDate, num, compact, daysBetween, initials } from '../utils';

const STATUS_COLORS = { Pending: 'var(--orange)', Processing: 'var(--blue)', Shipped: '#8b5cf6', Delivered: 'var(--green)', Cancelled: 'var(--red)' };

export default function Analytics() {
  const { state, money } = useStore();
  const [period, setPeriod] = useState('30');

  const a = useMemo(() => {
    const today = todayISO();
    const earliest = state.orders.reduce((m, o) => (o.date < m ? o.date : m), today);
    const from = period === 'all' ? earliest : addDays(today, -(Number(period) - 1));
    const orders = state.orders.filter((o) => o.date >= from);
    const live = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = live.reduce((s, o) => s + o.total, 0);

    const n = daysBetween(from, today) + 1;
    const byDay = {};
    live.forEach((o) => { byDay[o.date] = (byDay[o.date] || 0) + o.total; });
    const series = Array.from({ length: n }, (_, i) => {
      const d = addDays(from, i);
      return { label: fmtDate(d), short: fmtDate(d, { month: 'short', day: 'numeric' }), revenue: byDay[d] || 0 };
    });

    const prod = Object.fromEntries(state.products.map((p) => [p.id, p]));
    const cats = {};
    live.forEach((o) => { const c = prod[o.productId]?.category || 'Other'; cats[c] = (cats[c] || 0) + o.total; });

    const statuses = Object.keys(STATUS_COLORS).map((s) => ({ label: s, value: orders.filter((o) => o.status === s).length, color: STATUS_COLORS[s] }));

    const spend = {};
    live.forEach((o) => { spend[o.customerId] = (spend[o.customerId] || 0) + o.total; });
    const top = Object.entries(spend).sort((x, y) => y[1] - x[1]).slice(0, 5)
      .map(([id, amt]) => ({ c: state.customers.find((c) => c.id === id), amt })).filter((x) => x.c);

    return {
      orders, revenue, series, statuses, top,
      categories: Object.entries(cats).map(([label, value]) => ({ label, value })).sort((x, y) => y.value - x.value),
      aov: revenue / (live.length || 1),
      buyers: new Set(orders.map((o) => o.customerId)).size,
      cancelRate: orders.length ? (orders.filter((o) => o.status === 'Cancelled').length / orders.length) * 100 : 0,
    };
  }, [state.orders, state.products, state.customers, period]);

  return (
    <>
      <PageHead title="Analytics" sub="Sales performance from your orders">
        <Chips value={period} onChange={setPeriod} options={[{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: 'all', label: 'All time' }]} />
      </PageHead>

      <div className="tiles">
        <Tile label="Revenue" value={money(a.revenue)} sub="Excludes cancelled" />
        <Tile label="Orders" value={num(a.orders.length)} />
        <Tile label="Avg. order value" value={money(a.aov)} />
        <Tile label="Customers who ordered" value={num(a.buyers)} sub={`${a.cancelRate.toFixed(1)}% cancel rate`} />
      </div>

      <div className="card">
        <div className="card-head"><h3>Revenue over time</h3></div>
        <LineChart data={a.series} height={200} format={compact} series={[{ key: 'revenue', label: 'revenue', color: 'var(--blue)', fmt: money }]} />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h3>Orders by status</h3></div>
          <Donut data={a.statuses} format={num} center={<><strong>{a.orders.length}</strong><span className="muted small">orders</span></>} />
        </div>
        <div className="card">
          <div className="card-head"><h3>Revenue by category</h3></div>
          {a.categories.length ? <BarChart data={a.categories} format={compact} /> : <p className="muted">No sales in this period.</p>}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Top customers</h3></div>
        {a.top.length === 0 ? <p className="muted">No sales in this period.</p> : (
          <div className="rank-list">
            {a.top.map(({ c, amt }, i) => (
              <button key={c.id} className="rank" onClick={() => go('customers', { q: c.name })}>
                <span className="muted">{i + 1}</span>
                <span className="mini-avatar">{initials(c.name)}</span>
                <span className="ellipsis">{c.name}<span className="muted small"> · {c.type}</span></span>
                <b>{money(amt)}</b>
                <span className="rank-bar"><i style={{ width: `${(amt / a.top[0].amt) * 100}%` }} /></span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

import { useMemo, useState } from 'react';
import {
  Plus, Download, ChevronDown, Eye, LayoutGrid, MousePointerClick, Inbox,
  TrendingUp, TrendingDown, Store, Truck, Warehouse, Star, BarChart3, Package, X,
  Target, BadgePercent, Users,
} from 'lucide-react';
import { useStore } from '../store-context';
import { go } from '../route';
import { windowMetrics } from '../metrics';
import { todayISO, addDays, fmtDate, num, pct, compact, downloadCsv } from '../utils';
import { Menu, Modal, ProductIcon, Field } from '../components/ui';
import { LineChart, BarChart, Donut, Gauge } from '../components/charts';
import AIAssistant from '../components/AIAssistant';
import DateRangePicker from '../components/DateRangePicker';
import AddWidgetPanel, { WIDGETS } from '../components/AddWidgetPanel';

const PRESETS = { 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days' };
const CUSTOMER_ICONS = { Store, Truck, Warehouse };

function Change({ value }) {
  const up = value >= 0;
  return (
    <span className={`pill ${up ? 'up' : 'down'}`}>
      {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {Math.abs(value)}%
    </span>
  );
}

export default function Dashboard() {
  const { state, setPref, money, moneyShort, toast } = useStore();
  const [range, setRange] = useState(() => ({ preset: '30', from: addDays(todayISO(), -29), to: todayISO() }));
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);
  const m = useMemo(() => windowMetrics(range.from, range.to), [range.from, range.to]);

  const setPreset = (v) => {
    if (v === 'custom') return;
    setRange({ preset: v, from: addDays(todayISO(), -(Number(v) - 1)), to: todayISO() });
  };

  const stats = [
    { key: 'views', label: 'Page Views', icon: Eye },
    { key: 'visitors', label: 'Visitors', icon: LayoutGrid },
    { key: 'clicks', label: 'Click', icon: MousePointerClick },
    { key: 'orders', label: 'Orders', icon: Inbox },
  ];

  const topProducts = useMemo(() => [...state.products].sort((a, b) => b.sold - a.sold).slice(0, 5), [state.products]);
  const busiest = m.weekday.reduce((a, b) => (b.value > a.value ? b : a));
  const periodName = `${fmtDate(range.from)} – ${fmtDate(range.to)}`;
  const fileTag = `${range.from}_to_${range.to}`;

  const exportAll = () => {
    downloadCsv(`dashboard_${fileTag}.csv`, [
      ['Date', 'Profit', 'Previous period profit', 'Visitors'],
      ...m.series.map((d) => [d.label, d.current, d.previous, d.visitors]),
      [],
      ['Metric', 'This period', 'Previous period', 'Change %'],
      ...stats.map((s) => [s.label, m.totals[s.key], m.prev[s.key], pct(m.totals[s.key], m.prev[s.key])]),
      ['Profit', m.totals.profit, m.prev.profit, pct(m.totals.profit, m.prev.profit)],
    ]);
    toast('Dashboard exported as CSV');
  };

  const exportProducts = () => {
    downloadCsv('best-selling-products.csv', [
      ['ID', 'Name', 'Sold', 'Revenue', 'Rating'],
      ...topProducts.map((p) => [`#${p.id}`, p.name, p.sold, p.sold * p.price, p.rating]),
    ]);
    toast('Best selling products exported');
  };

  // ---------- Repeat customer rate ----------
  const target = state.prefs.repeatTarget ?? 80;
  const repeatGap = target - m.repeat;
  const repeatWeeks = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const to = addDays(range.to, -7 * (7 - i));
    return { label: fmtDate(addDays(to, -6), { month: 'short', day: 'numeric' }), value: windowMetrics(addDays(to, -6), to).repeat };
  }), [range.to]);
  const loyaltyDiscount = () => go('discounts', { create: 'LOYAL15', percent: 15 });
  const exportRepeat = () => {
    downloadCsv(`repeat-rate_${fileTag}.csv`, [['Week starting', 'Repeat rate %', 'Target %'], ...repeatWeeks.map((w) => [w.label, w.value, target])]);
    toast('Repeat rate exported');
  };

  const removeWidget = (id) => setPref('widgets', (l) => l.filter((x) => x !== id));

  // ---------- Optional widgets ----------
  const renderWidget = (id) => {
    const w = WIDGETS.find((x) => x.id === id);
    let body = null;
    if (id === 'device') {
      const v = m.totals.visitors;
      body = <Donut data={[
        { label: 'Mobile', value: Math.round(v * 0.58), color: 'var(--blue)' },
        { label: 'Desktop', value: Math.round(v * 0.32), color: 'var(--green)' },
        { label: 'Tablet', value: Math.round(v * 0.1), color: 'var(--orange)' },
      ]} center={<><strong>{compact(v)}</strong><span className="muted small">visitors</span></>} />;
    } else if (id === 'overview') {
      const t = m.totals;
      body = (
        <div className="kpis">
          <div><span className="muted small">Profit</span><strong>{moneyShort(t.profit)}</strong><Change value={pct(t.profit, m.prev.profit)} /></div>
          <div><span className="muted small">Avg. order value</span><strong>{money(t.profit / (t.orders || 1))}</strong></div>
          <div><span className="muted small">Conversion</span><strong>{((t.orders / (t.visitors || 1)) * 100).toFixed(1)}%</strong></div>
          <div><span className="muted small">Click-through</span><strong>{((t.clicks / (t.views || 1)) * 100).toFixed(1)}%</strong></div>
        </div>
      );
    } else if (id === 'orders') {
      const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
      body = <BarChart height={150} format={num} data={statuses.map((s) => ({ label: s.slice(0, 7), value: state.orders.filter((o) => o.status === s).length }))} />;
    } else if (id === 'trend') {
      body = <LineChart data={m.series} height={130} series={[{ key: 'visitors', label: 'visitors', color: 'var(--orange)', fmt: num }]} />;
    } else if (id === 'segment') {
      const by = (t) => state.customers.filter((c) => c.type === t).length;
      body = <Donut format={num} data={[
        { label: 'Retailers', value: by('Retailer'), color: 'var(--blue)' },
        { label: 'Distributors', value: by('Distributor'), color: 'var(--green)' },
        { label: 'Wholesalers', value: by('Wholesaler'), color: 'var(--orange)' },
      ]} center={<><strong>{state.customers.length}</strong><span className="muted small">customers</span></>} />;
    }
    return (
      <div key={id} className="card">
        <div className="card-head">
          <h3>{w.title}</h3>
          <Menu items={[{ label: 'Remove widget', icon: X, danger: true, onClick: () => { removeWidget(id); toast(`${w.title} removed`); } }]} />
        </div>
        {body}
      </div>
    );
  };

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <div className="page-actions">
          <DateRangePicker value={range} onChange={setRange} />
          <label className="select">
            <select value={range.preset} onChange={(e) => setPreset(e.target.value)} aria-label="Date range preset">
              {Object.entries(PRESETS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              {range.preset === 'custom' && <option value="custom">Custom ({m.n} days)</option>}
            </select>
            <ChevronDown size={14} />
          </label>
          <button className="btn-outline" onClick={() => setWidgetsOpen(true)}><Plus size={15} /> Add widget</button>
          <button className="btn-primary" onClick={exportAll}><Download size={15} /> Export</button>
        </div>
      </div>

      <section className="stats">
        {stats.map(({ key, label, icon: Icon }) => (
          <button key={key} className="card stat clickable-card" onClick={() => go('analytics')} title="Open analytics">
            <div className="stat-head"><span>{label}</span><Icon size={16} className="stat-icon" /></div>
            <div className="stat-row">
              <strong>{num(m.totals[key])}</strong>
              <Change value={pct(m.totals[key], m.prev[key])} />
            </div>
            <p className="muted small">vs. {num(m.prev[key])} last period</p>
          </button>
        ))}
      </section>

      <section className="layout">
        <div className="col">
          {/* Total profit */}
          <div className="card profit">
            <div className="profit-top">
              <div className="profit-summary">
                <div className="card-head"><h3>Total Profit</h3></div>
                <strong className="big">{moneyShort(m.totals.profit)}</strong>
                <div className="row gap-sm">
                  <Change value={pct(m.totals.profit, m.prev.profit)} />
                  <span className="muted small">vs. last period</span>
                </div>
              </div>
              <div className="profit-chart">
                <div className="chart-menu">
                  <Menu items={[
                    { label: 'Export CSV', icon: Download, onClick: exportAll },
                    { label: 'Open analytics', icon: BarChart3, onClick: () => go('analytics') },
                  ]} />
                </div>
                <LineChart data={m.series} format={(v) => compact(v)} series={[
                  { key: 'current', label: 'this period', color: 'var(--blue)', fmt: money },
                  { key: 'previous', label: 'previous period', color: 'var(--muted-2)', dashed: true, fmt: money },
                ]} />
              </div>
            </div>

            <div className="customers">
              <div className="card-head">
                <h4>Customers</h4>
                <Menu items={[{ label: 'View customers', icon: Store, onClick: () => go('customers') }]} />
              </div>
              <div className="customer-row">
                {m.customers.map((c) => {
                  const Icon = CUSTOMER_ICONS[c.icon];
                  return (
                    <button key={c.label} className="customer" style={{ '--c': c.color, flexGrow: c.value }}
                      onClick={() => go('customers', { type: c.label.slice(0, -1) })} title={`View ${c.label.toLowerCase()}`}>
                      <div className="row gap-sm"><Icon size={15} color={c.color} /><strong>{num(c.value)}</strong></div>
                      <span className="muted small">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Best selling */}
          <div className="card">
            <div className="card-head">
              <h3>Best Selling Products</h3>
              <Menu items={[
                { label: 'View all products', icon: Package, onClick: () => go('products') },
                { label: 'Export CSV', icon: Download, onClick: exportProducts },
              ]} />
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>ID</th><th>Name</th><th className="num">Sold</th><th className="num">Revenue</th><th className="num">Rating</th></tr>
                </thead>
                <tbody>
                  {topProducts.map((p) => (
                    <tr key={p.id} className="clickable" onClick={() => go('products', { q: p.name })}>
                      <td className="muted">#{p.id}</td>
                      <td><div className="product"><ProductIcon name={p.icon} /><span className="ellipsis" title={p.name}>{p.name}</span></div></td>
                      <td className="num">{num(p.sold)} sold</td>
                      <td className="num">
                        <span className={`pill ${p.trend === 'up' ? 'up' : 'down'}`}>
                          {p.trend === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{money(p.sold * p.price)}
                        </span>
                      </td>
                      <td className="num"><span className="rating"><Star size={13} fill="currentColor" />({p.rating.toFixed(1)})</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card">
            <div className="card-head">
              <h3>Most Day Active</h3>
              <Menu items={[
                { label: 'Export CSV', icon: Download, onClick: () => { downloadCsv(`active-days_${fileTag}.csv`, [['Day', 'Visitors'], ...m.weekday.map((d) => [d.label, d.value])]); toast('Exported'); } },
                { label: 'Open analytics', icon: BarChart3, onClick: () => go('analytics') },
              ]} />
            </div>
            <BarChart data={m.weekday} format={num} />
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Repeat Customer Rate</h3>
              <Menu items={[
                { label: 'Change target', icon: Target, onClick: () => setTargetOpen(true) },
                { label: 'Create loyalty discount', icon: BadgePercent, onClick: loyaltyDiscount },
                { label: 'View customers', icon: Users, onClick: () => go('customers') },
                { label: 'Export CSV', icon: Download, onClick: exportRepeat },
              ]} />
            </div>
            <Gauge value={m.repeat}>
              <strong>{m.repeat}%</strong>
              <span className={`small ${repeatGap <= 0 ? 'tone-green' : 'muted'}`}>
                {repeatGap <= 0 ? `Target of ${target}% reached!` : `${repeatGap} pts below ${target}% target`}
              </span>
              <button className="btn-soft" onClick={() => setRepeatOpen(true)}>Show details</button>
            </Gauge>
          </div>

          <AIAssistant busiestDay={busiest} />
        </div>
      </section>

      {state.prefs.widgets.length > 0 && (
        <section className="widgets-area">
          <div className="section-title">
            <h3>Your widgets</h3>
            <button className="btn-outline" onClick={() => setWidgetsOpen(true)}><Plus size={14} /> Manage</button>
          </div>
          <div className="widget-grid">{state.prefs.widgets.map(renderWidget)}</div>
        </section>
      )}

      <AddWidgetPanel open={widgetsOpen} onClose={() => setWidgetsOpen(false)} />

      <Modal open={repeatOpen} title="Repeat customer rate" onClose={() => setRepeatOpen(false)} width={560}
        footer={<>
          <button className="btn-outline" onClick={() => { setRepeatOpen(false); setTargetOpen(true); }}><Target size={14} /> Change target</button>
          <button className="btn-primary" onClick={loyaltyDiscount}><BadgePercent size={14} /> Create loyalty discount</button>
        </>}>
        {(() => {
          const total = m.customers.reduce((s, c) => s + c.value, 0);
          const returning = Math.round((total * m.repeat) / 100);
          return (
            <>
              <p className="muted small">{periodName}</p>
              <div className="kpis repeat-kpis">
                <div><span className="muted small">Repeat rate</span><strong>{m.repeat}%</strong></div>
                <div><span className="muted small">Target</span><strong>{target}%</strong></div>
                <div><span className="muted small">Returning</span><strong>{num(returning)}</strong></div>
                <div><span className="muted small">New</span><strong>{num(total - returning)}</strong></div>
              </div>
              <h4 className="sub-title">Last 8 weeks</h4>
              <BarChart data={repeatWeeks} format={(v) => `${v}%`} height={150} />
              <p className="muted small" style={{ marginTop: 12 }}>
                {repeatGap <= 0
                  ? 'You are above target. Keep follow-ups and loyalty perks going.'
                  : `You need ${repeatGap} more points to hit ${target}%. A loyalty discount for returning customers is a quick way to close the gap.`}
              </p>
            </>
          );
        })()}
      </Modal>

      {targetOpen && <TargetModal value={target} onClose={() => setTargetOpen(false)}
        onSave={(v) => { setPref('repeatTarget', v); setTargetOpen(false); toast(`Repeat rate target set to ${v}%`); }} />}
    </>
  );
}

function TargetModal({ value, onClose, onSave }) {
  const [v, setV] = useState(String(value));
  const n = Number(v);
  const ok = Number.isInteger(n) && n >= 1 && n <= 100;
  return (
    <Modal open title="Repeat rate target" onClose={onClose} width={400}
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!ok} form="target-form">Save</button></>}>
      <form id="target-form" onSubmit={(e) => { e.preventDefault(); if (ok) onSave(n); }}>
        <Field label="Target (%)" error={!ok ? 'Enter a whole number from 1 to 100' : null} hint="The share of customers you want to come back and buy again">
          <input type="number" min="1" max="100" value={v} onChange={(e) => setV(e.target.value)} autoFocus />
        </Field>
      </form>
    </Modal>
  );
}

// Traffic & profit numbers for the dashboard, generated per calendar day.
// The same date always gives the same numbers, so changing the date range is consistent.
import { hashStr, addDays, daysBetween, fmtDate } from './utils';

const noise = (iso, salt) => (hashStr(iso + salt) % 1000) / 1000; // 0..1
const WEEKDAY_BOOST = [0.85, 1.0, 1.4, 0.95, 0.8, 0.9, 1.05]; // Sun..Sat
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dayStats(iso) {
  const t = daysBetween('2024-01-01', iso);
  const dow = new Date(iso + 'T00:00:00').getDay();
  const growth = 1 + t / 2500 + 0.12 * Math.sin(t / 11);
  const views = Math.round(520 * WEEKDAY_BOOST[dow] * growth * (0.85 + 0.3 * noise(iso, 'v')));
  const visitors = Math.round(views * 0.38 * (0.9 + 0.2 * noise(iso, 'u')));
  const clicks = Math.round(visitors * 0.45 * (0.85 + 0.3 * noise(iso, 'c')));
  const orders = Math.round(clicks * 0.43 * (0.85 + 0.3 * noise(iso, 'o')));
  const profit = Math.round(orders * 360 * (0.85 + 0.3 * noise(iso, 'p')));
  return { iso, dow, views, visitors, clicks, orders, profit };
}

const sum = (days, k) => days.reduce((s, d) => s + d[k], 0);

export function windowMetrics(from, to) {
  const n = Math.max(1, daysBetween(from, to) + 1);
  const days = Array.from({ length: n }, (_, i) => dayStats(addDays(from, i)));
  const prevDays = Array.from({ length: n }, (_, i) => dayStats(addDays(from, i - n)));

  const keys = ['views', 'visitors', 'clicks', 'orders', 'profit'];
  const totals = Object.fromEntries(keys.map((k) => [k, sum(days, k)]));
  const prev = Object.fromEntries(keys.map((k) => [k, sum(prevDays, k)]));

  const series = days.map((d, i) => ({
    label: fmtDate(d.iso),
    short: fmtDate(d.iso, { month: 'short', day: 'numeric' }),
    current: d.profit,
    previous: prevDays[i].profit,
    visitors: d.visitors,
  }));

  const weekday = WEEKDAYS.map((label, dow) => ({
    label,
    value: sum(days.filter((d) => d.dow === dow), 'visitors'),
  }));

  const customerTotal = Math.round(totals.visitors * 0.78);
  const customers = [
    { label: 'Retailers', value: Math.round(customerTotal * 0.59), color: 'var(--blue)', icon: 'Store' },
    { label: 'Distributors', value: Math.round(customerTotal * 0.29), color: 'var(--green)', icon: 'Truck' },
    { label: 'Wholesalers', value: Math.round(customerTotal * 0.12), color: 'var(--orange)', icon: 'Warehouse' },
  ];

  const repeat = Math.round(60 + 14 * noise(from + to, 'r'));
  return { n, series, totals, prev, weekday, customers, repeat };
}

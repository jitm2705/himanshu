// Demo data the app starts with (and returns to on "Reset demo data").
import { rng, todayISO, addDays } from './utils';

const PRODUCTS = [
  ['Hybrid Active Noise Cancelling Headphones', 'Audio', 'Headphones', 129, 2310, 5.0, 84],
  ['Casio G-Shock Shock Resistant Watch', 'Watches', 'Watch', 99, 1230, 4.8, 46],
  ['SAMSUNG Galaxy S25 Ultra', 'Phones', 'Smartphone', 1299, 812, 4.7, 18],
  ['Xbox Wireless Gaming Controller', 'Gaming', 'Gamepad2', 59, 645, 4.5, 120],
  ['Timex Men’s Easy Reader Watch', 'Watches', 'Watch', 45, 572, 4.5, 73],
  ['Kindle Paperwhite (16 GB)', 'Electronics', 'BookOpen', 149, 488, 4.6, 39],
  ['Mechanical Keyboard RGB', 'Accessories', 'Keyboard', 89, 431, 4.4, 61],
  ['Wireless Ergonomic Mouse', 'Accessories', 'Mouse', 29, 402, 4.3, 0],
  ['Portable Bluetooth Speaker', 'Audio', 'Speaker', 79, 366, 4.6, 52],
  ['iPad Air 11-inch', 'Tablets', 'Tablet', 599, 290, 4.8, 12],
  ['Fitness Smart Watch', 'Watches', 'Watch', 249, 254, 4.2, 33],
  ['Aluminium Laptop Stand', 'Accessories', 'Laptop', 39, 211, 4.4, 95],
];

const NAMES = [
  'Aarav Sharma', 'Olivia Brown', 'Liam Wilson', 'Priya Patel', 'Noah Garcia', 'Emma Davis',
  'Rohan Mehta', 'Sophia Martinez', 'Lucas Anderson', 'Ananya Iyer', 'Mason Thomas', 'Isabella Moore',
  'Kabir Singh', 'Mia Jackson', 'Ethan White', 'Diya Reddy', 'James Harris', 'Charlotte Clark',
  'Vihaan Gupta', 'Amelia Lewis', 'Benjamin Hall', 'Saanvi Nair', 'Henry Young', 'Harper King',
];
const CITIES = ['New York', 'London', 'Mumbai', 'Toronto', 'Sydney', 'Berlin', 'Delhi', 'Austin', 'Dubai', 'Singapore'];
const TYPES = ['Retailer', 'Retailer', 'Retailer', 'Distributor', 'Distributor', 'Wholesaler'];
const METHODS = ['Card', 'UPI', 'PayPal', 'Bank transfer'];

export function createSeed() {
  const r = rng(7);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const today = todayISO();

  const products = PRODUCTS.map(([name, category, icon, price, sold, rating, stock], i) => ({
    id: String(83001 + i), name, category, icon, price, sold, rating, stock, trend: r() > 0.35 ? 'up' : 'down',
  }));

  const customers = NAMES.map((name, i) => ({
    id: `C-${1001 + i}`,
    name,
    email: name.toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.') + '@example.com',
    phone: `+1 555 01${String(10 + i).padStart(2, '0')}`,
    type: pick(TYPES),
    city: pick(CITIES),
    joined: addDays(today, -Math.floor(60 + r() * 600)),
  }));

  const orders = Array.from({ length: 64 }, (_, i) => {
    const age = Math.floor(r() * 90);
    const p = pick(products);
    const qty = 1 + Math.floor(r() * 3);
    let status;
    if (age < 3) status = r() < 0.6 ? 'Pending' : 'Processing';
    else if (age < 10) status = r() < 0.5 ? 'Processing' : 'Shipped';
    else status = r() < 0.9 ? 'Delivered' : 'Cancelled';
    return {
      id: `ORD-${10450 + i}`, customerId: pick(customers).id, productId: p.id,
      qty, total: p.price * qty, status, date: addDays(today, -age),
    };
  }).sort((a, b) => b.date.localeCompare(a.date));

  const invoices = orders
    .filter((o) => o.status !== 'Cancelled')
    .map((o, i) => ({
      id: `INV-${2001 + i}`, orderId: o.id, customerId: o.customerId, amount: o.total,
      issued: o.date, due: addDays(o.date, 14),
      paid: o.status === 'Delivered' ? r() < 0.85 : r() < 0.3,
    }));

  const transactions = [];
  invoices.filter((inv) => inv.paid).forEach((inv) => {
    const d = addDays(inv.issued, 1 + Math.floor(r() * 4));
    transactions.push({
      id: '', date: d > today ? today : d, type: 'Payment', method: pick(METHODS),
      amount: inv.amount, status: 'Completed', ref: inv.id,
    });
  });
  orders.filter((o) => o.status === 'Cancelled').forEach((o) => {
    transactions.push({ id: '', date: o.date, type: 'Refund', method: pick(METHODS), amount: -o.total, status: r() < 0.8 ? 'Completed' : 'Pending', ref: o.id });
  });
  [5, 35, 65].forEach((ago) => {
    transactions.push({ id: '', date: addDays(today, -ago), type: 'Payout', method: 'Bank transfer', amount: -Math.round(8000 + r() * 6000), status: 'Completed', ref: 'Bank ••4821' });
  });
  transactions.sort((a, b) => b.date.localeCompare(a.date)).forEach((t, i, all) => { t.id = `TXN-${5000 + all.length - i}`; });

  const posts = [
    ['Top 10 gadgets to gift this season', 'Published', 'A quick guide to the gadgets our customers love most this season.'],
    ['How to choose noise cancelling headphones', 'Published', 'ANC, battery life, comfort: what really matters when you buy.'],
    ['Behind the scenes: our new warehouse', 'Draft', 'A look at how we pack and ship your orders faster.'],
    ['Smartwatch buying guide 2025', 'Published', 'Fitness tracking, battery, and style compared.'],
    ['Summer sale announcement', 'Draft', 'Our biggest discounts of the year are coming soon.'],
    ['Caring for your mechanical keyboard', 'Published', 'Cleaning, keycaps and switch maintenance tips.'],
  ].map(([title, status, body], i) => ({
    id: `POST-${101 + i}`, title, status, body, author: i % 2 ? 'Content Team' : 'Alex Johnson',
    updated: addDays(today, -Math.floor(r() * 40)),
  }));

  const discounts = [
    ['WELCOME10', 10, 182, 500, 60, true],
    ['FREESHIP', 5, 96, 0, 30, true],
    ['GADGET20', 20, 47, 100, 14, true],
    ['SUMMER25', 25, 300, 300, -20, true],
    ['VIP30', 30, 8, 50, 90, false],
  ].map(([code, percent, uses, limit, days, active], i) => ({
    id: `D-${i + 1}`, code, percent, uses, limit, expires: addDays(today, days), active,
  }));

  const now = Date.now();
  const notifications = [
    ['New order ORD-10450 received', 20],
    ['Wireless Ergonomic Mouse is out of stock', 180],
    ['Invoice INV-2003 is overdue', 60 * 26],
    ['Weekly report is ready to download', 60 * 50],
  ].map(([text, minsAgo], i) => ({ id: `N-${i + 1}`, text, time: new Date(now - minsAgo * 60000).toISOString(), read: i > 1 }));

  return {
    version: 1,
    products, customers, orders, invoices, transactions, posts, discounts, notifications,
    tickets: [],
    store: {
      name: 'Shopeers', tagline: 'Gadgets and gear you’ll love', email: 'support@shopeers.example',
      currency: 'USD', accent: '#2563eb', open: true, announcement: 'Free shipping on orders over $50',
    },
    profile: { name: 'Alex Johnson', email: 'alex@shopeers.example', role: 'Store owner' },
    prefs: {
      dark: false, collapsed: false, premium: false, widgets: [],
      notifyOrders: true, notifyMarketing: false, weeklyReport: true,
    },
  };
}

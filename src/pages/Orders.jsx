import { useMemo, useState } from 'react';
import { Plus, Download, Eye, Trash2, XCircle, CheckCircle2, Truck } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, SearchBox, Chips, DataTable, Status, Menu, Modal, Field, Confirm, ProductIcon } from '../components/ui';
import { fmtDate, todayISO, addDays, downloadCsv, contains, nextId, num } from '../utils';

const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export default function Orders({ params }) {
  const { state, set, add, update, remove, money, toast, notify } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [status, setStatus] = useState('All');
  const [viewing, setViewing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const cust = useMemo(() => Object.fromEntries(state.customers.map((c) => [c.id, c])), [state.customers]);
  const prod = useMemo(() => Object.fromEntries(state.products.map((p) => [p.id, p])), [state.products]);

  const rows = state.orders.filter((o) =>
    (status === 'All' || o.status === status) &&
    (!q || contains(`${o.id} ${cust[o.customerId]?.name || ''} ${prod[o.productId]?.name || ''}`, q)));

  const counts = Object.fromEntries(STATUSES.map((s) => [s, state.orders.filter((o) => o.status === s).length]));

  const setOrderStatus = (o, s) => {
    update('orders', o.id, { status: s });
    toast(`${o.id} marked as ${s}`);
  };

  const doDelete = (o) => {
    remove('orders', o.id);
    toast(`${o.id} deleted`, { action: { label: 'Undo', onClick: () => set('orders', (l) => [o, ...l].sort((a, b) => b.date.localeCompare(a.date))) } });
  };

  const exportCsv = () => {
    downloadCsv('orders.csv', [
      ['Order', 'Date', 'Customer', 'Product', 'Qty', 'Total', 'Status'],
      ...rows.map((o) => [o.id, o.date, cust[o.customerId]?.name, prod[o.productId]?.name, o.qty, o.total, o.status]),
    ]);
    toast(`${rows.length} orders exported`);
  };

  const columns = [
    { key: 'id', label: 'Order', render: (o) => <b>{o.id}</b> },
    { key: 'customer', label: 'Customer', sortValue: (o) => cust[o.customerId]?.name || '', render: (o) => cust[o.customerId]?.name || <span className="muted">Deleted customer</span> },
    {
      key: 'product', label: 'Product', sortValue: (o) => prod[o.productId]?.name || '',
      render: (o) => <div className="product"><ProductIcon name={prod[o.productId]?.icon} /><span className="ellipsis">{prod[o.productId]?.name || 'Deleted product'}</span></div>,
    },
    { key: 'qty', label: 'Qty', align: 'right' },
    { key: 'total', label: 'Total', align: 'right', render: (o) => money(o.total) },
    { key: 'date', label: 'Date', render: (o) => fmtDate(o.date) },
    {
      key: 'status', label: 'Status',
      render: (o) => (
        <select className={`status-select status ${toneOf(o.status)}`} value={o.status} aria-label={`Status of ${o.id}`}
          onClick={(e) => e.stopPropagation()} onChange={(e) => setOrderStatus(o, e.target.value)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      ),
    },
    {
      key: 'actions', label: '', sortable: false,
      render: (o) => (
        <Menu items={[
          { label: 'View details', icon: Eye, onClick: () => setViewing(o) },
          o.status !== 'Shipped' && o.status !== 'Delivered' && o.status !== 'Cancelled' && { label: 'Mark as shipped', icon: Truck, onClick: () => setOrderStatus(o, 'Shipped') },
          o.status !== 'Delivered' && o.status !== 'Cancelled' && { label: 'Mark as delivered', icon: CheckCircle2, onClick: () => setOrderStatus(o, 'Delivered') },
          o.status !== 'Cancelled' && { label: 'Cancel order', icon: XCircle, onClick: () => setOrderStatus(o, 'Cancelled') },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(o) },
        ]} />
      ),
    },
  ];

  return (
    <>
      <PageHead title="Orders" sub={`${state.orders.length} orders · ${counts.Pending + counts.Processing} need attention`}>
        <button className="btn-outline" onClick={exportCsv}><Download size={15} /> Export</button>
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={15} /> New order</button>
      </PageHead>

      <div className="card">
        <div className="toolbar">
          <Chips value={status} onChange={setStatus}
            options={[{ value: 'All', label: 'All', count: state.orders.length }, ...STATUSES.map((s) => ({ value: s, label: s, count: counts[s] }))]} />
          <SearchBox value={q} onChange={setQ} placeholder="Search order, customer, product..." />
        </div>
        <DataTable columns={columns} rows={rows} onRowClick={setViewing} />
      </div>

      <Modal open={!!viewing} title={viewing ? `Order ${viewing.id}` : ''} onClose={() => setViewing(null)}
        footer={<button className="btn-outline" onClick={() => setViewing(null)}>Close</button>}>
        {viewing && (() => {
          const o = state.orders.find((x) => x.id === viewing.id) || viewing;
          const c = cust[o.customerId], p = prod[o.productId];
          const inv = state.invoices.find((i) => i.orderId === o.id);
          return (
            <div className="detail-list">
              <div><span>Status</span><Status value={o.status} /></div>
              <div><span>Date</span><b>{fmtDate(o.date)}</b></div>
              <div><span>Customer</span><b>{c ? `${c.name} · ${c.email}` : 'Deleted customer'}</b></div>
              <div><span>Product</span><b>{p?.name || 'Deleted product'}</b></div>
              <div><span>Unit price</span><b>{money(o.total / o.qty)}</b></div>
              <div><span>Quantity</span><b>{o.qty}</b></div>
              <div><span>Total</span><b>{money(o.total)}</b></div>
              <div><span>Invoice</span><b>{inv ? `${inv.id} · ${inv.paid ? 'Paid' : 'Unpaid'}` : '—'}</b></div>
            </div>
          );
        })()}
      </Modal>

      {creating && <NewOrder onClose={() => setCreating(false)} onCreate={(order, product, customer) => {
        add('orders', order);
        update('products', product.id, (p) => ({ stock: p.stock - order.qty, sold: p.sold + order.qty }));
        add('invoices', {
          id: nextId(state.invoices, 'INV-'), orderId: order.id, customerId: order.customerId,
          amount: order.total, issued: order.date, due: addDays(order.date, 14), paid: false,
        });
        if (state.prefs.notifyOrders) notify(`New order ${order.id} from ${customer.name}`);
        toast(`Order ${order.id} created (${money(order.total)})`);
        setCreating(false);
      }} />}

      <Confirm open={!!deleting} title="Delete order?" onClose={() => setDeleting(null)}
        message={deleting ? `${deleting.id} will be removed. You can undo right after.` : ''} onConfirm={() => doDelete(deleting)} />
    </>
  );
}

function toneOf(s) {
  return { Pending: 'orange', Processing: 'blue', Shipped: 'purple', Delivered: 'green', Cancelled: 'red' }[s];
}

function NewOrder({ onClose, onCreate }) {
  const { state, money } = useStore();
  const [customerId, setCustomerId] = useState(state.customers[0]?.id || '');
  const [productId, setProductId] = useState(state.products.find((p) => p.stock > 0)?.id || '');
  const [qty, setQty] = useState(1);
  const [status, setStatus] = useState('Pending');
  const [errors, setErrors] = useState({});
  const product = state.products.find((p) => p.id === productId);
  const customer = state.customers.find((c) => c.id === customerId);

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!customer) err.customer = 'Choose a customer';
    if (!product) err.product = 'Choose a product';
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1) err.qty = 'Enter a whole number, 1 or more';
    else if (product && n > product.stock) err.qty = `Only ${product.stock} in stock`;
    setErrors(err);
    if (Object.keys(err).length) return;
    onCreate({
      id: nextId(state.orders, 'ORD-'), customerId, productId, qty: n,
      total: product.price * n, status, date: todayISO(),
    }, product, customer);
  };

  return (
    <Modal open title="New order" onClose={onClose}
      footer={<>
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn-primary" form="new-order">Create order</button>
      </>}>
      {state.customers.length === 0 || state.products.length === 0 ? (
        <p className="muted">Add at least one customer and one product first.</p>
      ) : (
        <form id="new-order" className="form-grid" onSubmit={submit} noValidate>
          <Field label="Customer" error={errors.customer} full>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
            </select>
          </Field>
          <Field label="Product" error={errors.product} full>
            <select value={productId} onChange={(e) => setProductId(e.target.value)}>
              {state.products.map((p) => <option key={p.id} value={p.id} disabled={p.stock === 0}>{p.name} — {money(p.price)}{p.stock === 0 ? ' (out of stock)' : ` (${num(p.stock)} left)`}</option>)}
            </select>
          </Field>
          <Field label="Quantity" error={errors.qty}>
            <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.slice(0, 4).map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <div className="form-total full">Total <b>{product ? money(product.price * (Number(qty) || 0)) : '—'}</b></div>
        </form>
      )}
    </Modal>
  );
}

import { useMemo, useState } from 'react';
import { Plus, Download, Pencil, Trash2, Eye, Mail, Phone, MapPin } from 'lucide-react';
import { useStore } from '../store-context';
import { go } from '../route';
import { PageHead, SearchBox, Chips, DataTable, Status, Menu, Modal, Field, Confirm } from '../components/ui';
import { fmtDate, todayISO, downloadCsv, contains, nextId, initials } from '../utils';

const TYPES = ['Retailer', 'Distributor', 'Wholesaler'];
const CITIES = ['New York', 'London', 'Mumbai', 'Toronto', 'Sydney', 'Berlin', 'Delhi', 'Austin', 'Dubai', 'Singapore'];

export default function Customers({ params }) {
  const { state, add, update, remove, set, money, toast } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [type, setType] = useState(TYPES.includes(params.get('type')) ? params.get('type') : 'All');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Orders count & total spent per customer, computed from real orders
  const stats = useMemo(() => {
    const s = {};
    state.orders.forEach((o) => {
      s[o.customerId] ??= { orders: 0, spent: 0 };
      s[o.customerId].orders++;
      if (o.status !== 'Cancelled') s[o.customerId].spent += o.total;
    });
    return s;
  }, [state.orders]);

  const rows = state.customers
    .filter((c) => (type === 'All' || c.type === type) && (!q || contains(`${c.name} ${c.email} ${c.city} ${c.phone}`, q)))
    .map((c) => ({ ...c, orders: stats[c.id]?.orders || 0, spent: stats[c.id]?.spent || 0 }));

  const tryDelete = (c) => {
    if (stats[c.id]?.orders) {
      toast(`${c.name} has ${stats[c.id].orders} orders and can’t be deleted.`, { kind: 'error' });
      return;
    }
    setDeleting(c);
  };
  const doDelete = (c) => {
    const index = state.customers.findIndex((x) => x.id === c.id);
    remove('customers', c.id);
    toast(`${c.name} deleted`, { action: { label: 'Undo', onClick: () => set('customers', (l) => [...l.slice(0, index), c, ...l.slice(index)]) } });
  };

  const columns = [
    {
      key: 'name', label: 'Customer',
      render: (c) => (
        <div className="product">
          <span className="mini-avatar">{initials(c.name)}</span>
          <div className="ellipsis"><div>{c.name}</div><div className="muted small ellipsis">{c.email}</div></div>
        </div>
      ),
    },
    { key: 'type', label: 'Type' },
    { key: 'city', label: 'City' },
    { key: 'orders', label: 'Orders', align: 'right' },
    { key: 'spent', label: 'Spent', align: 'right', render: (c) => money(c.spent) },
    { key: 'joined', label: 'Joined', render: (c) => fmtDate(c.joined) },
    {
      key: 'actions', label: '', sortable: false,
      render: (c) => (
        <Menu items={[
          { label: 'View', icon: Eye, onClick: () => setViewing(c) },
          { label: 'Edit', icon: Pencil, onClick: () => setEditing(c) },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => tryDelete(c) },
        ]} />
      ),
    },
  ];

  const viewed = viewing && state.customers.find((c) => c.id === viewing.id);
  const viewedOrders = viewed ? state.orders.filter((o) => o.customerId === viewed.id) : [];

  return (
    <>
      <PageHead title="Customers" sub={`${state.customers.length} customers`}>
        <button className="btn-outline" onClick={() => {
          downloadCsv('customers.csv', [['ID', 'Name', 'Email', 'Phone', 'Type', 'City', 'Orders', 'Spent', 'Joined'], ...rows.map((c) => [c.id, c.name, c.email, c.phone, c.type, c.city, c.orders, c.spent, c.joined])]);
          toast(`${rows.length} customers exported`);
        }}><Download size={15} /> Export</button>
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Add customer</button>
      </PageHead>

      <div className="card">
        <div className="toolbar">
          <Chips value={type} onChange={setType} options={[{ value: 'All', label: 'All', count: state.customers.length }, ...TYPES.map((t) => ({ value: t, label: t + 's', count: state.customers.filter((c) => c.type === t).length }))]} />
          <SearchBox value={q} onChange={setQ} placeholder="Search name, email, city..." />
        </div>
        <DataTable columns={columns} rows={rows} onRowClick={setViewing} initialSort={{ key: 'spent', dir: 'desc' }} />
      </div>

      <Modal open={!!viewed} title={viewed?.name || ''} onClose={() => setViewing(null)}
        footer={<>
          <button className="btn-outline" onClick={() => { setEditing(viewed); setViewing(null); }}><Pencil size={14} /> Edit</button>
          <button className="btn-primary" onClick={() => go('orders', { q: viewed.name })}>View orders</button>
        </>}>
        {viewed && (
          <>
            <div className="contact-lines">
              <span><Mail size={14} /> {viewed.email}</span>
              <span><Phone size={14} /> {viewed.phone}</span>
              <span><MapPin size={14} /> {viewed.city}</span>
            </div>
            <div className="detail-list">
              <div><span>Type</span><b>{viewed.type}</b></div>
              <div><span>Customer since</span><b>{fmtDate(viewed.joined)}</b></div>
              <div><span>Orders</span><b>{viewedOrders.length}</b></div>
              <div><span>Total spent</span><b>{money(stats[viewed.id]?.spent || 0)}</b></div>
            </div>
            {viewedOrders.length > 0 && (
              <>
                <h4 className="sub-title">Recent orders</h4>
                <div className="mini-list">
                  {viewedOrders.slice(0, 5).map((o) => (
                    <div key={o.id}><span>{o.id} · {fmtDate(o.date)}</span><span className="row gap-sm">{money(o.total)} <Status value={o.status} /></span></div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Modal>

      {editing && (
        <CustomerForm customer={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={(data) => {
          if (editing === 'new') {
            add('customers', { id: nextId(state.customers, 'C-'), joined: todayISO(), ...data });
            toast(`${data.name} added`);
          } else {
            update('customers', editing.id, data);
            toast(`${data.name} saved`);
          }
          setEditing(null);
        }} />
      )}

      <Confirm open={!!deleting} title="Delete customer?" onClose={() => setDeleting(null)}
        message={deleting ? `${deleting.name} will be removed.` : ''} onConfirm={() => doDelete(deleting)} />
    </>
  );
}

function CustomerForm({ customer, onClose, onSave }) {
  const [f, setF] = useState(() => customer
    ? { name: customer.name, email: customer.email, phone: customer.phone, type: customer.type, city: customer.city }
    : { name: '', email: '', phone: '', type: 'Retailer', city: '' });
  const [errors, setErrors] = useState({});
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (f.name.trim().length < 2) err.name = 'Enter the customer’s name';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) err.email = 'Enter a valid email';
    if (f.phone && !/^[+\d][\d\s()-]{6,}$/.test(f.phone.trim())) err.phone = 'Enter a valid phone number';
    if (!f.city.trim()) err.city = 'City is required';
    setErrors(err);
    if (Object.keys(err).length) return;
    onSave({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), type: f.type, city: f.city.trim() });
  };

  return (
    <Modal open title={customer ? 'Edit customer' : 'Add customer'} onClose={onClose}
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" form="customer-form">{customer ? 'Save changes' : 'Add customer'}</button></>}>
      <form id="customer-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name" error={errors.name} full><input value={f.name} onChange={ch('name')} autoFocus /></Field>
        <Field label="Email" error={errors.email}><input type="email" value={f.email} onChange={ch('email')} /></Field>
        <Field label="Phone" error={errors.phone}><input type="tel" value={f.phone} onChange={ch('phone')} /></Field>
        <Field label="Type"><select value={f.type} onChange={ch('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="City" error={errors.city}>
          <input value={f.city} onChange={ch('city')} list="cities" />
          <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
      </form>
    </Modal>
  );
}

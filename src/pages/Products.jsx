import { useState } from 'react';
import { Plus, Download, Pencil, Trash2, Star, PackagePlus } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, SearchBox, Chips, DataTable, Status, Menu, Modal, Field, Confirm, ProductIcon, PRODUCT_ICONS, Tile } from '../components/ui';
import { downloadCsv, contains, nextId, num } from '../utils';

const stockStatus = (s) => (s === 0 ? 'Out of stock' : s < 20 ? 'Low stock' : 'In stock');

export default function Products({ params }) {
  const { state, add, update, remove, set, money, toast } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [cat, setCat] = useState('All');
  const [editing, setEditing] = useState(null); // product or 'new'
  const [deleting, setDeleting] = useState(null);
  const [restocking, setRestocking] = useState(null);

  const categories = [...new Set(state.products.map((p) => p.category))].sort();
  const rows = state.products.filter((p) => (cat === 'All' || p.category === cat) && (!q || contains(`${p.name} ${p.id} ${p.category}`, q)));

  const doDelete = (p) => {
    const index = state.products.findIndex((x) => x.id === p.id);
    remove('products', p.id);
    toast(`${p.name} deleted`, { action: { label: 'Undo', onClick: () => set('products', (l) => [...l.slice(0, index), p, ...l.slice(index)]) } });
  };

  const columns = [
    {
      key: 'name', label: 'Product',
      render: (p) => (
        <div className="product">
          <ProductIcon name={p.icon} />
          <div className="ellipsis"><div className="ellipsis" title={p.name}>{p.name}</div><div className="muted small">#{p.id}</div></div>
        </div>
      ),
    },
    { key: 'category', label: 'Category' },
    { key: 'price', label: 'Price', align: 'right', render: (p) => money(p.price) },
    { key: 'stock', label: 'Stock', align: 'right', render: (p) => <span className="row gap-sm end">{num(p.stock)} <Status value={stockStatus(p.stock)} /></span> },
    { key: 'sold', label: 'Sold', align: 'right', render: (p) => num(p.sold) },
    { key: 'rating', label: 'Rating', align: 'right', render: (p) => <span className="rating"><Star size={13} fill="currentColor" />{p.rating.toFixed(1)}</span> },
    {
      key: 'actions', label: '', sortable: false,
      render: (p) => (
        <Menu items={[
          { label: 'Edit', icon: Pencil, onClick: () => setEditing(p) },
          { label: 'Restock', icon: PackagePlus, onClick: () => setRestocking(p) },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(p) },
        ]} />
      ),
    },
  ];

  const low = state.products.filter((p) => p.stock > 0 && p.stock < 20).length;
  const out = state.products.filter((p) => p.stock === 0).length;
  const value = state.products.reduce((s, p) => s + p.price * p.stock, 0);

  return (
    <>
      <PageHead title="Products" sub={`${state.products.length} products in ${categories.length} categories`}>
        <button className="btn-outline" onClick={() => {
          downloadCsv('products.csv', [['ID', 'Name', 'Category', 'Price', 'Stock', 'Sold', 'Rating'], ...rows.map((p) => [p.id, p.name, p.category, p.price, p.stock, p.sold, p.rating])]);
          toast(`${rows.length} products exported`);
        }}><Download size={15} /> Export</button>
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Add product</button>
      </PageHead>

      <div className="tiles">
        <Tile label="Products" value={state.products.length} />
        <Tile label="Inventory value" value={money(value)} />
        <Tile label="Low stock" value={low} tone={low ? 'orange' : undefined} />
        <Tile label="Out of stock" value={out} tone={out ? 'red' : undefined} />
      </div>

      <div className="card">
        <div className="toolbar">
          <Chips value={cat} onChange={setCat} options={[{ value: 'All', label: 'All', count: state.products.length }, ...categories.map((c) => ({ value: c, label: c, count: state.products.filter((p) => p.category === c).length }))]} />
          <SearchBox value={q} onChange={setQ} placeholder="Search products..." />
        </div>
        <DataTable columns={columns} rows={rows} onRowClick={setEditing} />
      </div>

      {editing && (
        <ProductForm product={editing === 'new' ? null : editing} categories={categories} onClose={() => setEditing(null)}
          onSave={(data) => {
            if (editing === 'new') {
              const id = nextId(state.products, '');
              add('products', { id, sold: 0, rating: 0, trend: 'up', ...data });
              toast(`${data.name} added`);
            } else {
              update('products', editing.id, data);
              toast(`${data.name} saved`);
            }
            setEditing(null);
          }} />
      )}

      {restocking && <Restock product={restocking} onClose={() => setRestocking(null)} onSave={(n) => {
        update('products', restocking.id, (p) => ({ stock: p.stock + n }));
        toast(`Added ${n} units to ${restocking.name}`);
        setRestocking(null);
      }} />}

      <Confirm open={!!deleting} title="Delete product?" onClose={() => setDeleting(null)}
        message={deleting ? `“${deleting.name}” will be removed from your catalogue.` : ''} onConfirm={() => doDelete(deleting)} />
    </>
  );
}

function ProductForm({ product, categories, onClose, onSave }) {
  const [f, setF] = useState(() => product
    ? { name: product.name, category: product.category, price: String(product.price), stock: String(product.stock), icon: product.icon }
    : { name: '', category: categories[0] || '', price: '', stock: '', icon: 'Package' });
  const [errors, setErrors] = useState({});
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!f.name.trim()) err.name = 'Name is required';
    if (!f.category.trim()) err.category = 'Category is required';
    const price = Number(f.price), stock = Number(f.stock);
    if (!(price > 0)) err.price = 'Enter a price above 0';
    if (!Number.isInteger(stock) || stock < 0 || f.stock === '') err.stock = 'Enter a whole number, 0 or more';
    setErrors(err);
    if (Object.keys(err).length) return;
    onSave({ name: f.name.trim(), category: f.category.trim(), price, stock, icon: f.icon });
  };

  return (
    <Modal open title={product ? 'Edit product' : 'Add product'} onClose={onClose}
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" form="product-form">{product ? 'Save changes' : 'Add product'}</button></>}>
      <form id="product-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Product name" error={errors.name} full><input value={f.name} onChange={ch('name')} autoFocus /></Field>
        <Field label="Category" error={errors.category} hint="Pick one or type a new category">
          <input value={f.category} onChange={ch('category')} list="categories" />
          <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Icon">
          <select value={f.icon} onChange={ch('icon')}>{Object.keys(PRODUCT_ICONS).map((i) => <option key={i}>{i}</option>)}</select>
        </Field>
        <Field label="Price" error={errors.price}><input type="number" min="0" step="0.01" value={f.price} onChange={ch('price')} /></Field>
        <Field label="Stock" error={errors.stock}><input type="number" min="0" step="1" value={f.stock} onChange={ch('stock')} /></Field>
      </form>
    </Modal>
  );
}

function Restock({ product, onClose, onSave }) {
  const [n, setN] = useState('10');
  const val = Number(n);
  const ok = Number.isInteger(val) && val > 0;
  return (
    <Modal open title={`Restock ${product.name}`} onClose={onClose} width={420}
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!ok} onClick={() => onSave(val)}>Add stock</button></>}>
      <Field label={`Units to add (currently ${product.stock})`} error={!ok && n !== '' ? 'Enter a whole number above 0' : null}>
        <input type="number" min="1" value={n} onChange={(e) => setN(e.target.value)} autoFocus />
      </Field>
    </Modal>
  );
}

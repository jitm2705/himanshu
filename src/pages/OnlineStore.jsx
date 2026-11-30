import { useState } from 'react';
import { Save, RotateCcw, ShoppingBag, Search } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, Field, Toggle, ProductIcon } from '../components/ui';
import { moneyFmt } from '../utils';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'AUD', 'CAD', 'SGD'];
const ACCENTS = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#16a34a', '#0891b2', '#111827'];

export default function OnlineStore() {
  const { state, set, toast } = useStore();
  const [f, setF] = useState(state.store);
  const [errors, setErrors] = useState({});
  const dirty = JSON.stringify(f) !== JSON.stringify(state.store);
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const fmt = moneyFmt(f.currency);
  const featured = [...state.products].sort((a, b) => b.sold - a.sold).slice(0, 3);

  const save = (e) => {
    e.preventDefault();
    const err = {};
    if (!f.name.trim()) err.name = 'Store name is required';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) err.email = 'Enter a valid email';
    setErrors(err);
    if (Object.keys(err).length) return;
    set('store', { ...f, name: f.name.trim(), email: f.email.trim() });
    toast('Store settings saved');
  };

  return (
    <>
      <PageHead title="Online Store" sub="Customise how your storefront looks to customers">
        <button className="btn-outline" disabled={!dirty} onClick={() => { setF(state.store); setErrors({}); }}><RotateCcw size={15} /> Discard</button>
        <button className="btn-primary" disabled={!dirty} form="store-form"><Save size={15} /> Save changes</button>
      </PageHead>

      <div className="split">
        <form id="store-form" className="card form-grid" onSubmit={save} noValidate>
          <Field label="Store name" error={errors.name}><input value={f.name} onChange={ch('name')} /></Field>
          <Field label="Support email" error={errors.email}><input type="email" value={f.email} onChange={ch('email')} /></Field>
          <Field label="Tagline" full><input value={f.tagline} onChange={ch('tagline')} /></Field>
          <Field label="Announcement bar" full hint="Leave empty to hide it"><input value={f.announcement} onChange={ch('announcement')} /></Field>
          <Field label="Currency" hint="Used for prices across the whole app">
            <select value={f.currency} onChange={ch('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <div className="field">
            <span className="field-label">Brand colour</span>
            <div className="swatches">
              {ACCENTS.map((c) => (
                <button type="button" key={c} className={`swatch ${f.accent === c ? 'on' : ''}`} style={{ background: c }}
                  aria-label={`Colour ${c}`} onClick={() => setF((x) => ({ ...x, accent: c }))} />
              ))}
              <input type="color" value={f.accent} onChange={ch('accent')} aria-label="Custom colour" />
            </div>
          </div>
          <div className="full">
            <Toggle checked={f.open} onChange={(v) => setF((x) => ({ ...x, open: v }))} label="Store is open"
              desc={f.open ? 'Customers can browse and buy.' : 'Customers see a “closed” message.'} />
          </div>
        </form>

        <div className="card preview" style={{ '--accent': f.accent }}>
          <p className="muted small preview-label">Live preview {dirty && '· unsaved'}</p>
          <div className="shop">
            {f.announcement && <div className="shop-bar">{f.announcement}</div>}
            <div className="shop-nav">
              <b>{f.name || 'Your store'}</b>
              <span className="row gap-sm muted"><Search size={14} /><ShoppingBag size={14} /></span>
            </div>
            {f.open ? (
              <>
                <div className="shop-hero">
                  <h3>{f.tagline || 'Your tagline here'}</h3>
                  <button type="button" className="shop-btn">Shop now</button>
                </div>
                <div className="shop-grid">
                  {featured.map((p) => (
                    <div key={p.id} className="shop-item">
                      <ProductIcon name={p.icon} size={20} />
                      <span className="ellipsis small">{p.name}</span>
                      <b className="small">{fmt(p.price)}</b>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="shop-hero closed"><h3>We’re closed right now</h3><p className="muted small">Please check back soon.</p></div>
            )}
            <div className="shop-foot muted small">Questions? {f.email}</div>
          </div>
        </div>
      </div>
    </>
  );
}

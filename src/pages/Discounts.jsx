import { useState } from 'react';
import { Plus, Copy, Trash2, Pencil, Wand2 } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, SearchBox, DataTable, Status, Menu, Modal, Field, Confirm } from '../components/ui';
import { fmtDate, todayISO, addDays, contains, nextId, num } from '../utils';

export default function Discounts({ params }) {
  const { state, add, update, remove, set, toast } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [editing, setEditing] = useState(params.get('create') ? 'new' : null);
  const preset = params.get('create') ? { code: params.get('create'), percent: params.get('percent') || '10' } : null;
  const [deleting, setDeleting] = useState(null);
  const today = todayISO();

  const statusOf = (d) => (d.expires < today ? 'Expired' : d.limit && d.uses >= d.limit ? 'Expired' : d.active ? 'Active' : 'Inactive');
  const rows = state.discounts.map((d) => ({ ...d, status: statusOf(d) })).filter((d) => !q || contains(d.code, q));

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(`Copied ${code}`);
    } catch {
      toast('Couldn’t copy — select the code and copy it manually.', { kind: 'error' });
    }
  };

  const doDelete = (d) => {
    const index = state.discounts.findIndex((x) => x.id === d.id);
    remove('discounts', d.id);
    toast(`${d.code} deleted`, { action: { label: 'Undo', onClick: () => set('discounts', (l) => [...l.slice(0, index), d, ...l.slice(index)]) } });
  };

  const columns = [
    {
      key: 'code', label: 'Code',
      render: (d) => (
        <span className="row gap-sm">
          <code className="code">{d.code}</code>
          <button className="icon-btn ghost sm" aria-label={`Copy ${d.code}`} title="Copy" onClick={(e) => { e.stopPropagation(); copy(d.code); }}><Copy size={13} /></button>
        </span>
      ),
    },
    { key: 'percent', label: 'Discount', align: 'right', render: (d) => `${d.percent}% off` },
    { key: 'uses', label: 'Used', align: 'right', render: (d) => `${num(d.uses)}${d.limit ? ` / ${num(d.limit)}` : ''}` },
    { key: 'expires', label: 'Expires', render: (d) => fmtDate(d.expires) },
    { key: 'status', label: 'Status', render: (d) => <Status value={d.status} /> },
    {
      key: 'active', label: 'On', sortable: false,
      render: (d) => (
        <button type="button" role="switch" aria-checked={d.active} aria-label={`${d.code} enabled`} className={`toggle ${d.active ? 'on' : ''}`}
          onClick={(e) => { e.stopPropagation(); update('discounts', d.id, { active: !d.active }); toast(`${d.code} ${d.active ? 'turned off' : 'turned on'}`); }}>
          <span />
        </button>
      ),
    },
    {
      key: 'actions', label: '', sortable: false,
      render: (d) => (
        <Menu items={[
          { label: 'Edit', icon: Pencil, onClick: () => setEditing(d) },
          { label: 'Copy code', icon: Copy, onClick: () => copy(d.code) },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(d) },
        ]} />
      ),
    },
  ];

  return (
    <>
      <PageHead title="Discounts" sub={`${rows.filter((d) => d.status === 'Active').length} active codes`}>
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Create discount</button>
      </PageHead>
      <div className="card">
        <div className="toolbar">
          <h3>Discount codes</h3>
          <SearchBox value={q} onChange={setQ} placeholder="Search codes..." />
        </div>
        <DataTable columns={columns} rows={rows} onRowClick={setEditing} />
      </div>

      {editing && <DiscountForm discount={editing === 'new' ? null : editing} preset={preset} existing={state.discounts} onClose={() => setEditing(null)} onSave={(data) => {
        if (editing === 'new') {
          add('discounts', { id: nextId(state.discounts, 'D-'), uses: 0, active: true, ...data });
          toast(`${data.code} created`);
        } else {
          update('discounts', editing.id, data);
          toast(`${data.code} saved`);
        }
        setEditing(null);
      }} />}

      <Confirm open={!!deleting} title="Delete discount?" onClose={() => setDeleting(null)}
        message={deleting ? `${deleting.code} will stop working immediately.` : ''} onConfirm={() => doDelete(deleting)} />
    </>
  );
}

function randomCode() {
  const words = ['SAVE', 'DEAL', 'SHOP', 'GIFT', 'FLASH', 'HAPPY'];
  return words[Math.floor(Math.random() * words.length)] + Math.floor(10 + Math.random() * 90);
}

function DiscountForm({ discount, preset, existing, onClose, onSave }) {
  const [f, setF] = useState(() => discount
    ? { code: discount.code, percent: String(discount.percent), limit: String(discount.limit || ''), expires: discount.expires }
    : { code: preset && !existing.some((d) => d.code === preset.code) ? preset.code : randomCode(), percent: preset?.percent || '10', limit: '', expires: addDays(todayISO(), 30) });
  const [errors, setErrors] = useState({});
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: k === 'code' ? e.target.value.toUpperCase().replace(/\s/g, '') : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    const code = f.code.trim();
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) err.code = '3–20 letters, numbers, - or _';
    else if (existing.some((d) => d.code === code && d.id !== discount?.id)) err.code = 'This code already exists';
    const percent = Number(f.percent);
    if (!(percent >= 1 && percent <= 100)) err.percent = 'Between 1 and 100';
    const limit = f.limit === '' ? 0 : Number(f.limit);
    if (!Number.isInteger(limit) || limit < 0) err.limit = 'Whole number, or empty for unlimited';
    if (!f.expires) err.expires = 'Pick an end date';
    setErrors(err);
    if (Object.keys(err).length) return;
    onSave({ code, percent, limit, expires: f.expires });
  };

  return (
    <Modal open title={discount ? 'Edit discount' : 'Create discount'} onClose={onClose}
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" form="discount-form">{discount ? 'Save' : 'Create'}</button></>}>
      <form id="discount-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Code" error={errors.code} full>
          <div className="input-with-btn">
            <input value={f.code} onChange={ch('code')} autoFocus />
            <button type="button" className="btn-outline" onClick={() => setF((x) => ({ ...x, code: randomCode() }))}><Wand2 size={14} /> Generate</button>
          </div>
        </Field>
        <Field label="Percent off" error={errors.percent}><input type="number" min="1" max="100" value={f.percent} onChange={ch('percent')} /></Field>
        <Field label="Usage limit" error={errors.limit} hint="Leave empty for unlimited"><input type="number" min="0" value={f.limit} onChange={ch('limit')} /></Field>
        <Field label="Expires on" error={errors.expires} full><input type="date" value={f.expires} onChange={ch('expires')} /></Field>
      </form>
    </Modal>
  );
}

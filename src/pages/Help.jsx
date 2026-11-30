import { useState } from 'react';
import { Send, CheckCircle2, Trash2, BookOpen, MessageSquare, Mail } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, Field, SearchBox, DataTable, Status, Menu, Empty } from '../components/ui';
import { fmtDate, todayISO, contains, nextId } from '../utils';

const FAQ = [
  ['How do I add a new product?', 'Go to Products and click “Add product”. Fill in the name, category, price and stock, then save.'],
  ['How do I create an order manually?', 'Open Orders and click “New order”. Pick a customer and product, set the quantity, and create it. Stock goes down and an invoice is created automatically.'],
  ['How do I mark an invoice as paid?', 'In Finances → Invoices, open the “…” menu on an invoice and choose “Mark as paid”. A payment is added to Transactions.'],
  ['Can I change the currency?', 'Yes. Go to Online Store, pick a currency and save. Prices across the app update.'],
  ['How do I add widgets to the dashboard?', 'On the Dashboard click “Add widget” and select the widgets you want. The Free plan allows 3; Premium is unlimited.'],
  ['Where is my data stored?', 'In this demo, everything is saved in your browser. Use Settings → Reset demo data to start over.'],
  ['How do I export data?', 'Most pages have an “Export” button that downloads a CSV file you can open in Excel or Google Sheets.'],
];

export default function Help() {
  const { state, add, update, remove, toast, notify } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState({ subject: '', category: 'General', message: '' });
  const [errors, setErrors] = useState({});
  const faqs = FAQ.filter(([qq, a]) => !q || contains(qq + ' ' + a, q));

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (f.subject.trim().length < 3) err.subject = 'Add a short subject';
    if (f.message.trim().length < 10) err.message = 'Please describe the issue (10+ characters)';
    setErrors(err);
    if (Object.keys(err).length) return;
    const id = nextId(state.tickets, 'TCK-');
    add('tickets', { id, subject: f.subject.trim(), category: f.category, message: f.message.trim(), status: 'Open', created: todayISO() });
    notify(`Support ticket ${id} created`);
    toast(`Ticket ${id} submitted. We’ll reply to ${state.profile.email}.`);
    setF({ subject: '', category: 'General', message: '' });
  };

  const columns = [
    { key: 'id', label: 'Ticket', render: (t) => <b>{t.id}</b> },
    { key: 'subject', label: 'Subject' },
    { key: 'category', label: 'Category' },
    { key: 'created', label: 'Created', render: (t) => fmtDate(t.created) },
    { key: 'status', label: 'Status', render: (t) => <Status value={t.status} /> },
    {
      key: 'actions', label: '', sortable: false,
      render: (t) => (
        <Menu items={[
          t.status === 'Open' && { label: 'Close ticket', icon: CheckCircle2, onClick: () => { update('tickets', t.id, { status: 'Closed' }); toast(`${t.id} closed`); } },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => { remove('tickets', t.id); toast(`${t.id} deleted`); } },
        ]} />
      ),
    },
  ];

  return (
    <>
      <PageHead title="Help & Support" sub="Find answers or contact our team" />

      <div className="tiles">
        <button className="card tile link-tile" onClick={() => document.getElementById('faq').scrollIntoView({ behavior: 'smooth' })}><BookOpen size={18} className="tone-blue" /><strong>FAQ</strong><span className="muted small">Quick answers</span></button>
        <button className="card tile link-tile" onClick={() => { document.getElementById('contact').scrollIntoView({ behavior: 'smooth' }); document.querySelector('#contact input')?.focus({ preventScroll: true }); }}><MessageSquare size={18} className="tone-green" /><strong>Contact support</strong><span className="muted small">Usually replies in 24h</span></button>
        <div className="card tile"><Mail size={18} className="tone-orange" /><strong>Email</strong><span className="muted small">{state.store.email}</span></div>
      </div>

      <div className="grid-2">
        <div className="card" id="faq">
          <div className="card-head"><h3>Frequently asked questions</h3></div>
          <SearchBox value={q} onChange={setQ} placeholder="Search help..." />
          <div className="faq">
            {faqs.length === 0 ? <p className="muted small">No answers match “{q}”. Try contacting support.</p> : faqs.map(([qq, a]) => (
              <details key={qq}><summary>{qq}</summary><p className="muted">{a}</p></details>
            ))}
          </div>
        </div>

        <form className="card" id="contact" onSubmit={submit} noValidate>
          <div className="card-head"><h3>Contact support</h3></div>
          <div className="form-grid">
            <Field label="Subject" error={errors.subject} full><input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
            <Field label="Category" full>
              <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
                {['General', 'Billing', 'Orders', 'Technical issue', 'Feature request'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Message" error={errors.message} full>
              <textarea rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
            </Field>
          </div>
          <div className="row end"><button className="btn-primary"><Send size={15} /> Send message</button></div>
        </form>
      </div>

      <div className="card">
        <div className="card-head"><h3>Your tickets</h3></div>
        <DataTable columns={columns} rows={state.tickets} empty={<Empty title="No tickets yet">Messages you send appear here.</Empty>} />
      </div>
    </>
  );
}

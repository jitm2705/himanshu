import { useMemo, useState } from 'react';
import { Download, CheckCircle2, Undo2, BellRing, FileDown } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, SearchBox, Chips, DataTable, Status, Menu, Tile } from '../components/ui';
import { fmtDate, todayISO, downloadCsv, downloadFile, contains, nextId } from '../utils';

export default function Invoices({ params }) {
  const { state, set, update, add, money, toast, notify } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [filter, setFilter] = useState('All');
  const today = todayISO();

  const cust = useMemo(() => Object.fromEntries(state.customers.map((c) => [c.id, c])), [state.customers]);
  const statusOf = (i) => (i.paid ? 'Paid' : i.due < today ? 'Overdue' : 'Unpaid');

  const all = state.invoices.map((i) => ({ ...i, status: statusOf(i), customer: cust[i.customerId]?.name || 'Deleted customer' }));
  const rows = all.filter((i) => (filter === 'All' || i.status === filter) && (!q || contains(`${i.id} ${i.orderId} ${i.customer}`, q)));
  const sum = (s) => all.filter((i) => i.status === s).reduce((t, i) => t + i.amount, 0);
  const count = (s) => all.filter((i) => i.status === s).length;

  const markPaid = (inv) => {
    update('invoices', inv.id, { paid: true });
    add('transactions', {
      id: nextId(state.transactions, 'TXN-'), date: today, type: 'Payment', method: 'Card',
      amount: inv.amount, status: 'Completed', ref: inv.id,
    });
    toast(`${inv.id} marked as paid`);
  };
  const markUnpaid = (inv) => {
    update('invoices', inv.id, { paid: false });
    set('transactions', (l) => l.filter((t) => !(t.ref === inv.id && t.type === 'Payment')));
    toast(`${inv.id} marked as unpaid`);
  };
  const remind = (inv) => {
    toast(`Reminder sent to ${cust[inv.customerId]?.email || 'customer'} (demo)`);
    notify(`Payment reminder sent for ${inv.id}`);
  };
  const downloadInvoice = (inv) => {
    const c = cust[inv.customerId];
    const order = state.orders.find((o) => o.id === inv.orderId);
    const product = order && state.products.find((p) => p.id === order.productId);
    const lines = [
      `${state.store.name.toUpperCase()} — INVOICE ${inv.id}`,
      ''.padEnd(48, '='),
      `Issued:   ${fmtDate(inv.issued)}`,
      `Due:      ${fmtDate(inv.due)}`,
      `Status:   ${statusOf(inv)}`,
      '',
      `Bill to:  ${c?.name || 'Deleted customer'}`,
      `          ${c?.email || ''}`,
      `          ${c?.city || ''}`,
      '',
      `Order:    ${inv.orderId}`,
      `Item:     ${product?.name || 'Item'}${order ? ` × ${order.qty}` : ''}`,
      ''.padEnd(48, '-'),
      `TOTAL:    ${money(inv.amount)}`,
      '',
      `Questions? ${state.store.email}`,
    ];
    downloadFile(`${inv.id}.txt`, lines.join('\n'));
    toast(`${inv.id} downloaded`);
  };

  const columns = [
    { key: 'id', label: 'Invoice', render: (i) => <b>{i.id}</b> },
    { key: 'customer', label: 'Customer' },
    { key: 'orderId', label: 'Order', render: (i) => <span className="muted">{i.orderId}</span> },
    { key: 'issued', label: 'Issued', render: (i) => fmtDate(i.issued) },
    { key: 'due', label: 'Due', render: (i) => fmtDate(i.due) },
    { key: 'amount', label: 'Amount', align: 'right', render: (i) => money(i.amount) },
    { key: 'status', label: 'Status', render: (i) => <Status value={i.status} /> },
    {
      key: 'actions', label: '', sortable: false,
      render: (i) => (
        <Menu items={[
          !i.paid && { label: 'Mark as paid', icon: CheckCircle2, onClick: () => markPaid(i) },
          !i.paid && { label: 'Send reminder', icon: BellRing, onClick: () => remind(i) },
          i.paid && { label: 'Mark as unpaid', icon: Undo2, onClick: () => markUnpaid(i) },
          { label: 'Download invoice', icon: FileDown, onClick: () => downloadInvoice(i) },
        ]} />
      ),
    },
  ];

  return (
    <>
      <PageHead title="Invoices" sub={`${state.invoices.length} invoices`}>
        <button className="btn-outline" onClick={() => {
          downloadCsv('invoices.csv', [['Invoice', 'Order', 'Customer', 'Issued', 'Due', 'Amount', 'Status'], ...rows.map((i) => [i.id, i.orderId, i.customer, i.issued, i.due, i.amount, i.status])]);
          toast(`${rows.length} invoices exported`);
        }}><Download size={15} /> Export</button>
      </PageHead>

      <div className="tiles">
        <Tile label="Paid" value={money(sum('Paid'))} sub={`${count('Paid')} invoices`} tone="green" />
        <Tile label="Unpaid" value={money(sum('Unpaid'))} sub={`${count('Unpaid')} invoices`} tone="orange" />
        <Tile label="Overdue" value={money(sum('Overdue'))} sub={`${count('Overdue')} invoices`} tone="red" />
      </div>

      <div className="card">
        <div className="toolbar">
          <Chips value={filter} onChange={setFilter} options={['All', 'Paid', 'Unpaid', 'Overdue'].map((s) => ({ value: s, label: s, count: s === 'All' ? all.length : count(s) }))} />
          <SearchBox value={q} onChange={setQ} placeholder="Search invoice, order, customer..." />
        </div>
        <DataTable columns={columns} rows={rows} initialSort={{ key: 'issued', dir: 'desc' }} />
      </div>
    </>
  );
}

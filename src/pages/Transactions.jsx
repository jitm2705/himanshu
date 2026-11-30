import { useState } from 'react';
import { Download, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, SearchBox, Chips, DataTable, Status, Tile } from '../components/ui';
import { fmtDate, downloadCsv, contains } from '../utils';

export default function Transactions({ params }) {
  const { state, money, toast } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [type, setType] = useState('All');

  const all = state.transactions;
  const rows = all.filter((t) => (type === 'All' || t.type === type) && (!q || contains(`${t.id} ${t.ref} ${t.method}`, q)));
  const done = all.filter((t) => t.status === 'Completed');
  const moneyIn = done.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const moneyOut = done.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);

  const columns = [
    { key: 'id', label: 'Transaction', render: (t) => <b>{t.id}</b> },
    { key: 'date', label: 'Date', render: (t) => fmtDate(t.date) },
    {
      key: 'type', label: 'Type',
      render: (t) => <span className="row gap-sm">{t.amount >= 0 ? <ArrowDownLeft size={14} className="tone-green" /> : <ArrowUpRight size={14} className="tone-red" />}{t.type}</span>,
    },
    { key: 'method', label: 'Method' },
    { key: 'ref', label: 'Reference', render: (t) => <span className="muted">{t.ref}</span> },
    { key: 'amount', label: 'Amount', align: 'right', render: (t) => <b className={t.amount >= 0 ? 'tone-green' : 'tone-red'}>{t.amount >= 0 ? '+' : '−'}{money(Math.abs(t.amount))}</b> },
    { key: 'status', label: 'Status', render: (t) => <Status value={t.status} /> },
  ];

  return (
    <>
      <PageHead title="Transactions" sub="Payments in, refunds and payouts out">
        <button className="btn-outline" onClick={() => {
          downloadCsv('transactions.csv', [['ID', 'Date', 'Type', 'Method', 'Reference', 'Amount', 'Status'], ...rows.map((t) => [t.id, t.date, t.type, t.method, t.ref, t.amount, t.status])]);
          toast(`${rows.length} transactions exported`);
        }}><Download size={15} /> Export</button>
      </PageHead>

      <div className="tiles">
        <Tile label="Money in" value={money(moneyIn)} tone="green" sub="Completed payments" />
        <Tile label="Money out" value={money(moneyOut)} tone="red" sub="Refunds & payouts" />
        <Tile label="Net" value={money(moneyIn - moneyOut)} sub="In minus out" />
      </div>

      <div className="card">
        <div className="toolbar">
          <Chips value={type} onChange={setType} options={['All', 'Payment', 'Refund', 'Payout'].map((s) => ({ value: s, label: s === 'All' ? 'All' : s + 's', count: s === 'All' ? all.length : all.filter((t) => t.type === s).length }))} />
          <SearchBox value={q} onChange={setQ} placeholder="Search ID, reference, method..." />
        </div>
        <DataTable columns={columns} rows={rows} initialSort={{ key: 'date', dir: 'desc' }} />
      </div>
    </>
  );
}

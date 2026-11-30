import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X, MoreHorizontal, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Search, Inbox,
  Headphones, Watch, Smartphone, Gamepad2, BookOpen, Keyboard, Mouse, Speaker, Tablet, Laptop, Package,
  CheckCircle2, AlertCircle,
} from 'lucide-react';
import { useStore } from '../store-context';

export const PRODUCT_ICONS = { Headphones, Watch, Smartphone, Gamepad2, BookOpen, Keyboard, Mouse, Speaker, Tablet, Laptop, Package };
export function ProductIcon({ name, size = 15 }) {
  const Icon = PRODUCT_ICONS[name] || Package;
  return <span className="product-icon"><Icon size={size} /></span>;
}

// Close something when clicking outside it or pressing Escape
export function useOutside(ref, onOutside, active = true) {
  const cb = useRef(onOutside);
  useEffect(() => { cb.current = onOutside; });
  useEffect(() => {
    if (!active) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && cb.current();
    const onKey = (e) => e.key === 'Escape' && cb.current();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, active]);
}

export function Modal({ open, title, onClose, children, footer, width = 520 }) {
  const cb = useRef(onClose);
  useEffect(() => { cb.current = onClose; });
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && cb.current();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="modal-root">
      <div className="overlay show" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn ghost" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, title, message, confirmLabel = 'Delete', danger = true, onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={onClose} width={420}
      footer={<>
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </>}>
      <p className="muted">{message}</p>
    </Modal>
  );
}

// "..." dropdown menu. items: [{ label, icon, onClick, danger }]
export function Menu({ items, label = 'More options', align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false), open);
  return (
    <div className="menu" ref={ref}>
      <button className="icon-btn ghost sm" aria-label={label} aria-expanded={open}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div className={`menu-list ${align}`} onClick={(e) => e.stopPropagation()}>
          {items.filter(Boolean).map((it) => {
            const Icon = it.icon;
            return (
              <button key={it.label} className={`menu-item ${it.danger ? 'danger' : ''}`}
                onClick={() => { setOpen(false); it.onClick(); }}>
                {Icon && <Icon size={14} />}{it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted page-sub">{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children, full }) {
  return (
    <label className={`field ${error ? 'has-error' : ''} ${full ? 'full' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, desc }) {
  return (
    <label className="toggle-row">
      <span>
        <span className="toggle-label">{label}</span>
        {desc && <span className="muted small block">{desc}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} className={`toggle ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}><span /></button>
    </label>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="chips" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value}
          className={`chip ${value === o.value ? 'active' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}{o.count !== undefined && <span className="chip-count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search...' }) {
  return (
    <label className="search-box">
      <Search size={15} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      {value && <button className="clear" aria-label="Clear search" onClick={() => onChange('')}><X size={13} /></button>}
    </label>
  );
}

const STATUS_TONE = {
  Pending: 'orange', Processing: 'blue', Shipped: 'purple', Delivered: 'green', Cancelled: 'red',
  Paid: 'green', Unpaid: 'orange', Overdue: 'red', Published: 'green', Draft: 'gray',
  Active: 'green', Inactive: 'gray', Expired: 'gray', Completed: 'green', Failed: 'red',
  Open: 'blue', Closed: 'gray', 'In stock': 'green', 'Low stock': 'orange', 'Out of stock': 'red',
  Payment: 'green', Refund: 'red', Payout: 'purple',
};
export function Status({ value }) {
  return <span className={`status ${STATUS_TONE[value] || 'gray'}`}>{value}</span>;
}

export function Empty({ title = 'Nothing here yet', children }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      <strong>{title}</strong>
      {children && <span className="muted small">{children}</span>}
    </div>
  );
}

export function Tile({ label, value, sub, tone }) {
  return (
    <div className="card tile">
      <span className="muted small">{label}</span>
      <strong className={tone ? `tone-${tone}` : ''}>{value}</strong>
      {sub && <span className="muted small">{sub}</span>}
    </div>
  );
}

/**
 * Sortable, paginated table.
 * columns: [{ key, label, render?(row), sortValue?(row), align?: 'right', sortable?: false }]
 */
export function DataTable({ columns, rows, pageSize = 10, empty, onRowClick, initialSort }) {
  const [sort, setSort] = useState(initialSort || null);
  const [page, setPage] = useState(0);
  const [prevLen, setPrevLen] = useState(rows.length);
  if (prevLen !== rows.length) {
    setPrevLen(rows.length);
    setPage(0);
  }

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    const get = col?.sortValue || ((r) => r[sort.key]);
    return [...rows].sort((a, b) => {
      const x = get(a), y = get(b);
      const c = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return sort.dir === 'asc' ? c : -c;
    });
  }, [rows, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const p = Math.min(page, pages - 1);
  const view = sorted.slice(p * pageSize, (p + 1) * pageSize);

  const clickSort = (c) => {
    if (c.sortable === false) return;
    setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'asc' }));
  };

  if (rows.length === 0) return empty || <Empty title="No results" >Try a different search or filter.</Empty>;

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={`${c.align === 'right' ? 'num' : ''} ${c.sortable === false ? '' : 'sortable'}`}
                  onClick={() => clickSort(c)} aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  <span className="th">
                    {c.label}
                    {sort?.key === c.key && (sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? 'num' : ''}>{c.render ? c.render(r) : r[c.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > pageSize && (
        <div className="pager">
          <span className="muted small">
            Showing {p * pageSize + 1}–{Math.min((p + 1) * pageSize, sorted.length)} of {sorted.length}
          </span>
          <div className="row gap-sm">
            <button className="icon-btn ghost sm" disabled={p === 0} onClick={() => setPage(p - 1)} aria-label="Previous page"><ChevronLeft size={15} /></button>
            <span className="small">{p + 1} / {pages}</span>
            <button className="icon-btn ghost sm" disabled={p >= pages - 1} onClick={() => setPage(p + 1)} aria-label="Next page"><ChevronRight size={15} /></button>
          </div>
        </div>
      )}
    </>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.kind === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{t.text}</span>
          {t.action && (
            <button className="toast-action" onClick={() => { t.action.onClick(); dismissToast(t.id); }}>{t.action.label}</button>
          )}
          <button className="toast-x" aria-label="Dismiss" onClick={() => dismissToast(t.id)}><X size={13} /></button>
        </div>
      ))}
    </div>
  );
}

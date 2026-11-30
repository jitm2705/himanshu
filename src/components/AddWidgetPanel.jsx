import { useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import { useStore } from '../store-context';

export const WIDGETS = [
  { id: 'device', title: 'Visitors by Device', desc: 'Track how customers access your store across mobile, desktop, and tablet.', tag: 'Audience Insights', art: 'donut' },
  { id: 'overview', title: 'Dashboard Overview', desc: 'View key business metrics and performance trends in one place.', tag: 'Performance', art: 'stat' },
  { id: 'orders', title: 'Orders Performance', desc: 'Monitor order volume, fulfillment status, and sales activity in real time.', tag: 'Operations', art: 'bars' },
  { id: 'trend', title: 'Trend Analysis', desc: 'See how visitor numbers move day by day across the selected period.', tag: 'Strategy', art: 'line' },
  { id: 'segment', title: 'Customer Segmentation', desc: 'Group customers by type to plan targeted marketing.', tag: 'Marketing', art: 'donut2' },
];
const FREE_LIMIT = 3;

function Art({ type }) {
  if (type === 'donut' || type === 'donut2') {
    const [a, b] = type === 'donut' ? ['var(--blue)', 'var(--green)'] : ['var(--orange)', 'var(--blue)'];
    return (
      <svg viewBox="0 0 80 80" className="w-art">
        <circle cx="40" cy="40" r="28" fill="none" stroke="var(--track)" strokeWidth="10" />
        <circle cx="40" cy="40" r="28" fill="none" stroke={a} strokeWidth="10" strokeDasharray="110 176" transform="rotate(-90 40 40)" strokeLinecap="round" />
        <circle cx="40" cy="40" r="28" fill="none" stroke={b} strokeWidth="10" strokeDasharray="30 176" strokeDashoffset="-116" transform="rotate(-90 40 40)" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'bars') {
    return (
      <svg viewBox="0 0 80 80" className="w-art">
        {[30, 45, 22, 55].map((h, i) => (
          <rect key={i} x={10 + i * 16} y={70 - h} width="11" height={h} rx="3" fill={i === 3 ? 'var(--blue)' : 'var(--track)'} />
        ))}
      </svg>
    );
  }
  if (type === 'line') {
    return (
      <svg viewBox="0 0 80 80" className="w-art">
        <path d="M8 58 L24 50 L36 54 L50 38 L62 42 L74 22" fill="none" stroke="var(--orange)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 58 L24 50 L36 54 L50 38 L62 42 L74 22 L74 70 L8 70Z" fill="var(--orange)" opacity="0.12" />
      </svg>
    );
  }
  return (
    <div className="w-art stat-art">
      <strong>1,682</strong>
      <span className="pill up">+12%</span>
      <span className="muted small">vs. yesterday</span>
    </div>
  );
}

export default function AddWidgetPanel({ open, onClose }) {
  const { state, setPref, toast } = useStore();
  const added = state.prefs.widgets;
  const cb = useRef(onClose);
  useEffect(() => { cb.current = onClose; });
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && cb.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = (w) => {
    if (added.includes(w.id)) {
      setPref('widgets', (l) => l.filter((x) => x !== w.id));
      toast(`${w.title} removed from dashboard`);
    } else if (!state.prefs.premium && added.length >= FREE_LIMIT) {
      toast(`Free plan allows ${FREE_LIMIT} widgets. Upgrade to Premium for more.`, { kind: 'error' });
    } else {
      setPref('widgets', (l) => [...l, w.id]);
      toast(`${w.title} added to dashboard`);
    }
  };

  return (
    <>
      <div className={`overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open} inert={open ? undefined : ''}>
        <div className="drawer-head">
          <div>
            <h3>Add Widget</h3>
            <p className="muted small">{added.length} added{!state.prefs.premium && ` · Free plan limit ${FREE_LIMIT}`}</p>
          </div>
          <button className="icon-btn ghost" aria-label="Close" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="drawer-body">
          {WIDGETS.map((w) => {
            const on = added.includes(w.id);
            return (
              <div key={w.id} className={`widget ${on ? 'on' : ''}`}>
                <div className="widget-art"><Art type={w.art} /></div>
                <div className="widget-info">
                  <h4>{w.title}</h4>
                  <p className="muted small">{w.desc}</p>
                  <div className="widget-foot">
                    <span className="tag">#{w.tag}</span>
                    <button className={`btn-select ${on ? 'on' : ''}`} onClick={() => toggle(w)}>
                      {on ? <><Check size={13} /> Added</> : 'Select'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}

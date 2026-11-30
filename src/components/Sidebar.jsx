import { useState } from 'react';
import {
  LayoutDashboard, ShoppingCart, Package, Users, FileText, Store, Wallet,
  ChevronDown, BarChart3, BadgePercent, Settings, LifeBuoy, PanelLeft, Gem, Check,
} from 'lucide-react';
import { useStore } from '../store-context';
import { go } from '../route';
import { Modal } from './ui';

const FINANCE_PAGES = ['invoices', 'transactions', 'reports'];
const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

export default function Sidebar({ page, open, onClose }) {
  const { state, setPref, toast, notify } = useStore();
  const { collapsed, premium } = state.prefs;
  const [finOpen, setFinOpen] = useState(true);
  const [planOpen, setPlanOpen] = useState(false);

  const openOrders = state.orders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length;

  const nav = (p) => {
    go(p);
    onClose();
  };

  const togglePanel = () => (isMobile() ? onClose() : setPref('collapsed', (c) => !c));

  // Plain function (not a component) so buttons aren't re-created each render
  const item = (p, label, Icon, badge) => (
    <button key={p} className={`nav-item ${page === p ? 'active' : ''}`} onClick={() => nav(p)} title={collapsed ? label : undefined}>
      <Icon size={17} />
      <span className="nav-label">{label}</span>
      {badge > 0 && <span className="badge">{badge}</span>}
    </button>
  );

  const financeActive = FINANCE_PAGES.includes(page);

  const upgrade = () => {
    setPref('premium', true);
    setPlanOpen(false);
    toast('Welcome to Premium! All features unlocked.');
    notify('Your plan was upgraded to Premium');
  };
  const downgrade = () => {
    setPref('premium', false);
    setPlanOpen(false);
    toast('You are now on the Free plan.');
  };

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        <div className="brand">
          <button className="brand-home" onClick={() => nav('dashboard')} aria-label="Go to dashboard">
            <span className="brand-logo"><Gem size={16} /></span>
            <span className="nav-label">{state.store.name}</span>
          </button>
          <button className="icon-btn ghost collapse-btn" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={togglePanel}>
            <PanelLeft size={17} />
          </button>
        </div>

        <nav className="nav">
          {item('dashboard', 'Dashboard', LayoutDashboard)}
          {item('orders', 'Orders', ShoppingCart, openOrders)}
          {item('products', 'Products', Package)}
          {item('customers', 'Customers', Users)}
          {item('content', 'Content', FileText)}
          {item('store', 'Online Store', Store)}

          <div className="nav-divider" />

          <button className={`nav-item ${collapsed && financeActive ? 'active' : ''}`} aria-expanded={finOpen} title={collapsed ? 'Finances' : undefined}
            onClick={() => (collapsed ? nav('invoices') : setFinOpen((v) => !v))}>
            <Wallet size={17} />
            <span className="nav-label">Finances</span>
            <ChevronDown size={15} className={`chev nav-label ${finOpen ? 'up' : ''}`} />
          </button>
          {finOpen && !collapsed && (
            <div className="subnav">
              {[['invoices', 'Invoices'], ['transactions', 'Transactions'], ['reports', 'Reports']].map(([p, label]) => (
                <button key={p} className={`nav-sub ${page === p ? 'active' : ''}`} onClick={() => nav(p)}>{label}</button>
              ))}
            </div>
          )}
          {item('analytics', 'Analytics', BarChart3)}
          {item('discounts', 'Discounts', BadgePercent)}
        </nav>

        <div className="nav-bottom">
          {item('settings', 'Settings', Settings)}
          {item('help', 'Help & Support', LifeBuoy)}

          {collapsed ? (
            <button className="upgrade-mini" title={premium ? 'Premium plan' : 'Upgrade to Premium'} onClick={() => setPlanOpen(true)}>
              <Gem size={16} />
            </button>
          ) : (
            <div className="upgrade">
              <div className="upgrade-icon">{premium ? <Check size={15} /> : <Gem size={15} />}</div>
              <h4>{premium ? 'You’re on Premium' : 'Upgrade to Premium!'}</h4>
              <p>{premium ? 'All features are unlocked. Thanks for your support!' : 'Upgrade your account and unlock all of the benefits.'}</p>
              <button onClick={() => setPlanOpen(true)}>{premium ? 'Manage plan' : 'Upgrade premium'}</button>
            </div>
          )}
        </div>
      </aside>

      <Modal open={planOpen} title={premium ? 'Your plan' : 'Upgrade to Premium'} onClose={() => setPlanOpen(false)} width={600}>
        <div className="plans">
          <div className={`plan ${!premium ? 'current' : ''}`}>
            <h4>Free</h4>
            <strong>$0<span className="muted small"> / month</span></strong>
            <ul>
              <li><Check size={14} /> Dashboard &amp; orders</li>
              <li><Check size={14} /> Up to 3 widgets</li>
              <li><Check size={14} /> Email support</li>
            </ul>
            {premium ? <button className="btn-outline wide" onClick={downgrade}>Switch to Free</button> : <span className="plan-tag">Current plan</span>}
          </div>
          <div className={`plan featured ${premium ? 'current' : ''}`}>
            <h4>Premium</h4>
            <strong>$19<span className="muted small"> / month</span></strong>
            <ul>
              <li><Check size={14} /> Everything in Free</li>
              <li><Check size={14} /> Unlimited widgets</li>
              <li><Check size={14} /> Advanced reports &amp; exports</li>
              <li><Check size={14} /> Priority support</li>
            </ul>
            {premium ? <span className="plan-tag">Current plan</span> : <button className="btn-primary wide" onClick={upgrade}>Upgrade now</button>}
          </div>
        </div>
        <p className="muted small" style={{ marginTop: 12 }}>Demo only — no payment is taken.</p>
      </Modal>
    </>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Sun, Moon, Bell, PanelLeft, CheckCheck, Settings, LifeBuoy, LogOut,
  Package, Users, ShoppingCart, LayoutGrid, Trash2,
} from 'lucide-react';
import { useStore } from '../store-context';
import { go, PAGES } from '../route';
import { useOutside } from './ui';
import { initials, timeAgo, contains } from '../utils';

export default function Topbar({ onOpenMenu }) {
  const { state, set, setPref, toast } = useStore();
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const bellRef = useRef(null);
  const userRef = useRef(null);
  useOutside(searchRef, () => setSearchOpen(false), searchOpen);
  useOutside(bellRef, () => setBellOpen(false), bellOpen);
  useOutside(userRef, () => setUserOpen(false), userOpen);

  // Ctrl+K / ⌘K focuses search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const out = [];
    Object.entries(PAGES).forEach(([p, label]) => contains(label, q) && out.push({ icon: LayoutGrid, label, sub: 'Page', go: () => go(p) }));
    state.products.forEach((p) => contains(`${p.name} ${p.id} ${p.category}`, q) && out.push({ icon: Package, label: p.name, sub: `Product · #${p.id}`, go: () => go('products', { q: p.name }) }));
    state.customers.forEach((c) => contains(`${c.name} ${c.email}`, q) && out.push({ icon: Users, label: c.name, sub: `Customer · ${c.email}`, go: () => go('customers', { q: c.name }) }));
    state.orders.forEach((o) => contains(o.id, q) && out.push({ icon: ShoppingCart, label: o.id, sub: `Order · ${o.status}`, go: () => go('orders', { q: o.id }) }));
    return out.slice(0, 8);
  }, [q, state.products, state.customers, state.orders]);

  const choose = (r) => {
    r.go();
    setQ('');
    setSearchOpen(false);
    inputRef.current?.blur();
  };

  const onSearchKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    if (e.key === 'Enter' && results[sel]) choose(results[sel]);
  };

  const unread = state.notifications.filter((n) => !n.read).length;
  const markAll = () => set('notifications', (l) => l.map((n) => ({ ...n, read: true })));
  const openNote = (n) => {
    set('notifications', (l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    const t = n.text.toLowerCase();
    if (t.includes('order')) go('orders');
    else if (t.includes('stock')) go('products');
    else if (t.includes('invoice')) go('invoices');
    else if (t.includes('report')) go('reports');
    else if (t.includes('ticket')) go('help');
    setBellOpen(false);
  };

  return (
    <header className="topbar">
      <button className="icon-btn ghost menu-btn" aria-label="Open menu" onClick={onOpenMenu}>
        <PanelLeft size={18} />
      </button>

      <div className="search-wrap" ref={searchRef}>
        <label className="search">
          <Search size={15} />
          <input ref={inputRef} value={q} placeholder="Search anything..."
            onChange={(e) => { setQ(e.target.value); setSel(0); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)} onKeyDown={onSearchKey} />
          <kbd>Ctrl K</kbd>
        </label>
        {searchOpen && q.trim() && (
          <div className="popover search-results">
            {results.length === 0 ? (
              <p className="muted small pad">No matches for “{q}”</p>
            ) : results.map((r, i) => {
              const Icon = r.icon;
              return (
                <button key={r.sub + r.label} className={`result ${i === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => choose(r)}>
                  <Icon size={15} />
                  <span className="ellipsis">{r.label}</span>
                  <span className="muted small ellipsis">{r.sub}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        <button className="icon-btn ghost" aria-label="Toggle dark mode" title="Toggle dark mode" onClick={() => setPref('dark', (d) => !d)}>
          {state.prefs.dark ? <Moon size={17} /> : <Sun size={17} />}
        </button>

        <div className="menu" ref={bellRef}>
          <button className="icon-btn ghost bell" aria-label={`Notifications (${unread} unread)`} onClick={() => setBellOpen((o) => !o)}>
            <Bell size={17} />
            {unread > 0 && <span className="dot" />}
          </button>
          {bellOpen && (
            <div className="popover notif">
              <div className="popover-head">
                <h4>Notifications {unread > 0 && <span className="badge">{unread}</span>}</h4>
                <div className="row">
                  <button className="icon-btn ghost sm" title="Mark all as read" aria-label="Mark all as read" onClick={markAll}><CheckCheck size={15} /></button>
                  <button className="icon-btn ghost sm" title="Clear all" aria-label="Clear all" onClick={() => set('notifications', [])}><Trash2 size={14} /></button>
                </div>
              </div>
              {state.notifications.length === 0 ? (
                <p className="muted small pad">You’re all caught up.</p>
              ) : state.notifications.map((n) => (
                <button key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => openNote(n)}>
                  <span>{n.text}</span>
                  <span className="muted small">{timeAgo(n.time)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="menu" ref={userRef}>
          <button className="avatar" aria-label="Account menu" onClick={() => setUserOpen((o) => !o)}>{initials(state.profile.name)}</button>
          {userOpen && (
            <div className="popover user-menu">
              <div className="pad">
                <strong>{state.profile.name}</strong>
                <div className="muted small">{state.profile.email}</div>
              </div>
              <button className="menu-item" onClick={() => { go('settings'); setUserOpen(false); }}><Settings size={14} /> Profile &amp; settings</button>
              <button className="menu-item" onClick={() => { go('help'); setUserOpen(false); }}><LifeBuoy size={14} /> Help &amp; support</button>
              <button className="menu-item danger" onClick={() => { setUserOpen(false); toast('Signed out (demo). Your data is still saved.'); }}><LogOut size={14} /> Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

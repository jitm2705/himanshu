import { useEffect, useState } from 'react';
import { useStore } from './store-context';
import { useRoute, PAGES } from './route';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import { Toasts } from './components/ui';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Products from './pages/Products';
import Customers from './pages/Customers';
import Content from './pages/Content';
import OnlineStore from './pages/OnlineStore';
import Invoices from './pages/Invoices';
import Transactions from './pages/Transactions';
import Reports from './pages/Reports';
import Analytics from './pages/Analytics';
import Discounts from './pages/Discounts';
import Settings from './pages/Settings';
import Help from './pages/Help';

const PAGE_COMPONENTS = {
  dashboard: Dashboard,
  orders: Orders,
  products: Products,
  customers: Customers,
  content: Content,
  store: OnlineStore,
  invoices: Invoices,
  transactions: Transactions,
  reports: Reports,
  analytics: Analytics,
  discounts: Discounts,
  settings: Settings,
  help: Help,
};

export default function App() {
  const { state } = useStore();
  const { page, params, key } = useRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const Page = PAGE_COMPONENTS[page];

  useEffect(() => {
    document.documentElement.dataset.theme = state.prefs.dark ? 'dark' : 'light';
  }, [state.prefs.dark]);

  useEffect(() => {
    document.title = `${PAGES[page]} · ${state.store.name}`;
  }, [page, state.store.name]);

  return (
    <div className="app">
      <Sidebar page={page} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        {/* key: re-mount the page when the URL changes so search params apply */}
        <main className="content" key={key}>
          <Page params={params} />
        </main>
      </div>
      <Toasts />
    </div>
  );
}

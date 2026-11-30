// Tiny hash router: URLs look like  #/orders?q=ORD-10450
import { useEffect, useState } from 'react';

export const PAGES = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  products: 'Products',
  customers: 'Customers',
  content: 'Content',
  store: 'Online Store',
  invoices: 'Invoices',
  transactions: 'Transactions',
  reports: 'Reports',
  analytics: 'Analytics',
  discounts: 'Discounts',
  settings: 'Settings',
  help: 'Help & Support',
};

function parse() {
  const [path, qs = ''] = window.location.hash.replace(/^#\/?/, '').split('?');
  const page = PAGES[path] ? path : 'dashboard';
  return { page, params: new URLSearchParams(qs), key: window.location.hash };
}

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function go(page, params) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  window.location.hash = `/${page}${qs}`;
}

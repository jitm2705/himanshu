import { useEffect, useMemo, useReducer, useState } from 'react';
import { StoreContext } from './store-context';
import { createSeed } from './seed';
import { moneyFmt, compactMoneyFmt, uid } from './utils';

const KEY = 'shopeers-data-v1';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.version === 1) return saved;
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return createSeed();
}

function reducer(state, action) {
  if (action.type === 'reset') return createSeed();
  if (action.type === 'set') {
    const prev = state[action.key];
    const value = typeof action.value === 'function' ? action.value(prev) : action.value;
    return { ...state, [action.key]: value };
  }
  return state;
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [toasts, setToasts] = useState([]);

  // Save every change in the browser so it survives a refresh
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const actions = useMemo(() => {
    const set = (key, value) => dispatch({ type: 'set', key, value });
    const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));
    const toast = (text, opts = {}) => {
      const id = uid();
      setToasts((t) => [...t.slice(-3), { id, text, kind: opts.kind || 'ok', action: opts.action }]);
      setTimeout(() => dismissToast(id), opts.duration || 4000);
    };
    return {
      set,
      toast,
      dismissToast,
      add: (key, item) => set(key, (list) => [item, ...list]),
      update: (key, id, patch) =>
        set(key, (list) => list.map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x))),
      remove: (key, id) => set(key, (list) => list.filter((x) => x.id !== id)),
      setPref: (k, v) => set('prefs', (p) => ({ ...p, [k]: typeof v === 'function' ? v(p[k]) : v })),
      notify: (text) =>
        set('notifications', (l) => [{ id: uid(), text, time: new Date().toISOString(), read: false }, ...l].slice(0, 30)),
      reset: () => dispatch({ type: 'reset' }),
    };
  }, []);

  const currency = state.store.currency;
  const money = useMemo(() => moneyFmt(currency), [currency]);
  const moneyShort = useMemo(() => compactMoneyFmt(currency), [currency]);

  const value = useMemo(
    () => ({ state, ...actions, money, moneyShort, toasts }),
    [state, actions, money, moneyShort, toasts],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

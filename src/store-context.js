import { createContext, useContext } from 'react';

export const StoreContext = createContext(null);

// Access app data + actions from any component:
// const { state, add, update, remove, set, setPref, toast, notify, money } = useStore();
export const useStore = () => useContext(StoreContext);

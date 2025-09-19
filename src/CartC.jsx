import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { useAuth } from "./AuthC";

const API = "http://localhost:3001";
const CartC = createContext(null);
export const useCart = () => useContext(CartC);
const reducer = (s, a) => (a.type === "SET" ? { ...s, ...a.payload } : s);
export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { items: [], itemsCount: 0, total: 0 });
  const { user } = useAuth();
  async function reload() {
    if (!user) return dispatch({ type:"SET", payload:{ items: [], itemsCount: 0, total: 0 } });
    const r = await fetch(`${API}/api/cart?userId=${user.id}`);
    const d = await r.json();
    if (r.ok) dispatch({ type:"SET", payload: d });
  }
  useEffect(() => { reload().catch(()=>{}); }, [user?.id]); 
  const patchQty = async (serviceId, qty) => {
    if (!user) throw new Error("Войдите");
    const r = await fetch(`${API}/api/cart/items`, {
      method: "PATCH", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ userId: user.id, serviceId, qty })
    });
    const d = await r.json(); if (r.ok) dispatch({ type:"SET", payload: d });
  };
  const removeFromCart = async (serviceId) => {
    if (!user) throw new Error("Войдите");
    const r = await fetch(`${API}/api/cart/items/${serviceId}?userId=${user.id}`, { method: "DELETE" });
    const d = await r.json(); if (r.ok) dispatch({ type:"SET", payload: d });
  };
  const clearCart = async () => {
    if (!user) throw new Error("Войдите");
    const r = await fetch(`${API}/api/cart/clear?userId=${user.id}`, { method:"DELETE" });
    const d = await r.json(); if (r.ok) dispatch({ type:"SET", payload: d });
  };
  const value = useMemo(() => ({
    cart: state.items, itemsCount: state.itemsCount, total: state.total,
    patchQty, removeFromCart, clearCart, reload
  }), [state, user?.id]);

  return <CartC.Provider value={value}>{children}</CartC.Provider>;
}




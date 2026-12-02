import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { toDate } from './theme';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [authReady, setAuthReady] = useState(false);
  const [uid, setUid] = useState(null);
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [productsReady, setProductsReady] = useState(false);
  const [wholesale, setWholesale] = useState({});
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState({});
  const [loadError, setLoadError] = useState('');
  const cartLoaded = useRef(false);

  useEffect(() => api.onAuth((u) => { setUid(u ? u.uid : null); if (!u) { setUser(null); setCart({}); cartLoaded.current = false; } setAuthReady(true); }), []);

  // Live data. Everything below updates automatically when the admin changes something.
  useEffect(() => {
    if (!uid) return;
    const onErr = () => setLoadError('Could not load data. Check your internet connection.');
    const subs = [
      api.onUser(uid, setUser, onErr),
      api.onProducts((p) => { setProducts(p); setProductsReady(true); setLoadError(''); }, onErr),
      api.onOrders(uid, setOrders, onErr),
      api.onServices(uid, setServices, onErr),
    ];
    api.getSettings().then(setSettings);
    api.loadCart(uid).then((c) => { setCart(c); cartLoaded.current = true; });
    api.registerForPush(uid);
    return () => subs.forEach((u) => u && u());
  }, [uid]);

  const isApprovedDealer = user?.role === 'dealer' && user?.dealerStatus === 'approved';

  // Wholesale prices are only readable by approved dealers (enforced by Firestore rules).
  useEffect(() => {
    if (!isApprovedDealer) { setWholesale({}); return; }
    return api.onWholesale(setWholesale, () => {});
  }, [isApprovedDealer]);

  useEffect(() => {
    if (!uid || !cartLoaded.current) return;
    const t = setTimeout(() => api.saveCart(uid, cart).catch(() => {}), 600);
    return () => clearTimeout(t);
  }, [cart, uid]);

  const value = useMemo(() => {
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    const unitPrice = (p) => (isApprovedDealer && wholesale[p.id] ? wholesale[p.id] : p.retailPrice);
    const lines = Object.entries(cart).filter(([id]) => byId[id]).map(([id, qty]) => ({ product: byId[id], qty }));
    const subtotal = lines.reduce((s, l) => s + unitPrice(l.product) * l.qty, 0);
    const fee = settings.shippingFee ?? 99;
    const freeAt = settings.freeShippingThreshold ?? 999;
    const shipping = subtotal === 0 || subtotal >= freeAt ? 0 : fee;
    const sortDesc = (a, b) => (toDate(b.createdAt)?.getTime() || Date.now()) - (toDate(a.createdAt)?.getTime() || Date.now());
    return {
      authReady, user, isApprovedDealer, products, productsReady, byId, unitPrice, loadError,
      signIn: api.signIn, signOut: api.signOut, register: api.register,
      updateProfile: (data) => api.updateProfile(uid, data),
      cart, lines, subtotal, shipping, total: subtotal + shipping,
      cartCount: lines.reduce((s, l) => s + l.qty, 0),
      addToCart: (id, n = 1) => setCart((c) => ({ ...c, [id]: Math.min((c[id] || 0) + n, byId[id]?.stock ?? 99) })),
      setQty: (id, n) => setCart((c) => {
        const next = { ...c };
        if (n <= 0) delete next[id]; else next[id] = Math.min(n, byId[id]?.stock ?? 99);
        return next;
      }),
      orders: [...orders].sort(sortDesc),
      services: [...services].sort(sortDesc),
      placeOrder: async (address, payment = { method: 'cod', status: 'pending' }) => {
        if (isApprovedDealer) {
          const low = lines.find((l) => l.qty < (l.product.minBulkQty || 1));
          if (low) throw new Error(`Bulk minimum for ${low.product.name} is ${low.product.minBulkQty} units.`);
        }
        const stamp = Date.now();
        const id = await api.placeOrder({
          orderNumber: 'PF-' + String(stamp).slice(-7), userId: uid, userRole: user.role,
          customerSnapshot: { name: user.name, email: user.email, phone: user.phone || address.phone },
          items: lines.map((l) => ({ productId: l.product.id, name: l.product.name, unitPrice: unitPrice(l.product), qty: l.qty })),
          subtotal, shipping, total: subtotal + shipping, address,
          paymentMethod: payment.method, paymentStatus: payment.status, paymentReference: payment.reference || '', status: 'placed',
          statusHistory: [{ status: 'placed', at: stamp }],
        });
        setCart({});
        return id;
      },
      bookService: (req) => api.bookService({ ...req, userId: uid, customerSnapshot: { name: user.name, email: user.email, phone: user.phone || '' }, status: 'requested' }),
    };
  }, [authReady, user, uid, products, productsReady, wholesale, cart, orders, services, settings, loadError, isApprovedDealer]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

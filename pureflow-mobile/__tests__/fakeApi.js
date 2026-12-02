// In-memory stand-in for src/api.js so UI + store logic can be tested without Firebase.
const { catalogProducts } = require('../src/catalog');

const db = { uid: null, users: {}, passwords: {}, orders: [], services: [], wholesale: {}, products: catalogProducts, seq: 0 };
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const sub = (f) => { subs.add(f); f(); return () => subs.delete(f); };
let authCb = null;

const api = {
  async signIn(email, pw) {
    const u = Object.values(db.users).find((x) => x.email === email);
    if (!u || db.passwords[u.uid] !== pw) { const e = new Error('bad'); e.code = 'auth/invalid-credential'; throw e; }
    db.uid = u.uid; authCb && authCb(u);
  },
  async signOut() { db.uid = null; authCb && authCb(null); },
  async register({ name, email, phone, pw, role, businessName }) {
    const uid = 'u' + ++db.seq;
    db.users[uid] = { uid, name, email, phone, role, dealerStatus: role === 'dealer' ? 'pending' : null, businessName };
    db.passwords[uid] = pw; db.uid = uid; authCb && authCb({ uid });
  },
  onAuth(cb) { authCb = cb; cb(db.uid ? { uid: db.uid } : null); return () => {}; },
  onUser(uid, cb) { return sub(() => cb(db.users[uid] ? { ...db.users[uid] } : null)); },
  onProducts(cb) { return sub(() => cb(db.products.map((p) => ({ ...p })))); },
  onWholesale(cb) { return sub(() => cb({ ...db.wholesale })); },
  onOrders(uid, cb) { return sub(() => cb(db.orders.filter((o) => o.userId === uid).map((o) => ({ ...o })))); },
  onServices(uid, cb) { return sub(() => cb(db.services.filter((o) => o.userId === uid).map((o) => ({ ...o })))); },
  async getSettings() { return {}; },
  async loadCart() { return {}; },
  async saveCart() {},
  async placeOrder(o) { const id = 'o' + ++db.seq; db.orders.push({ id, ...o, createdAt: new Date() }); emit(); return id; },
  async bookService(r) { db.services.push({ id: 's' + ++db.seq, ...r, createdAt: new Date() }); emit(); },
  async updateProfile(uid, d) { Object.assign(db.users[uid], d); emit(); },
  async registerForPush() { return null; },
};

module.exports = { api, friendlyAuthError: (e) => (e.code === 'auth/invalid-credential' ? 'Email or password is incorrect.' : 'Something went wrong. Please try again.'), isConfigured: () => true, __db: db, __emit: emit,
  __reset() { Object.assign(db, { uid: null, users: {}, passwords: {}, orders: [], services: [], wholesale: {}, seq: 0 }); subs.clear(); } };

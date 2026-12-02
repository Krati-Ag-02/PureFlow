// The ONLY file that talks to Firebase on mobile. Screens use the store, the store uses this.
import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { initializeFirestore, doc, setDoc, getDoc, updateDoc, addDoc, collection, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { firebaseConfig } from './firebaseConfig';

export const isConfigured = () => !!firebaseConfig && !!firebaseConfig.apiKey && !String(firebaseConfig.apiKey).startsWith('YOUR_');

let app, auth, db;
if (isConfigured()) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  try { auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); } catch { auth = getAuth(app); }
  db = initializeFirestore(app, { experimentalForceLongPolling: true }); // more reliable on emulators
}

const noop = () => {};

export function friendlyAuthError(e) {
  const c = e?.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Email or password is incorrect.';
  if (c.includes('email-already-in-use')) return 'An account with this email already exists. Try signing in.';
  if (c.includes('weak-password')) return 'Choose a stronger password (at least 6 characters).';
  if (c.includes('network')) return 'No internet connection. Check your network and try again.';
  if (c.includes('too-many-requests')) return 'Too many attempts. Wait a minute and try again.';
  if (c.includes('permission-denied')) return 'You do not have permission to do that.';
  return 'Something went wrong. Please try again.';
}

export const api = {
  async signIn(email, pw) { await signInWithEmailAndPassword(auth, email, pw); },
  async signOut() { await signOut(auth); },
  async register({ name, email, phone, pw, role, businessName, gstin }) {
    const cred = await createUserWithEmailAndPassword(auth, email, pw);
    const uid = cred.user.uid;
    // Rules force role = customer|dealer and dealerStatus = pending for dealers. Only an admin can approve.
    await setDoc(doc(db, 'users', uid), {
      name, email, phone, role, dealerStatus: role === 'dealer' ? 'pending' : null,
      businessName: role === 'dealer' ? businessName : null, createdAt: serverTimestamp(),
    });
    if (role === 'dealer') {
      await setDoc(doc(db, 'dealerApplications', uid), {
        userId: uid, name, email, phone, businessName, gstin: gstin || '', status: 'pending', createdAt: serverTimestamp(),
      });
    }
  },
  onAuth(cb) { return auth ? onAuthStateChanged(auth, cb) : (cb(null), noop); },
  onUser(uid, cb, err) { return onSnapshot(doc(db, 'users', uid), (s) => cb(s.exists() ? { uid, ...s.data() } : null), err); },
  onProducts(cb, err) {
    return onSnapshot(query(collection(db, 'products'), where('isActive', '==', true)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), err);
  },
  onWholesale(cb, err) {
    return onSnapshot(collection(db, 'wholesalePrices'), (s) => cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data().price]))), err);
  },
  onOrders(uid, cb, err) {
    return onSnapshot(query(collection(db, 'orders'), where('userId', '==', uid)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), err);
  },
  onServices(uid, cb, err) {
    return onSnapshot(query(collection(db, 'serviceRequests'), where('userId', '==', uid)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), err);
  },
  async getSettings() {
    try { const s = await getDoc(doc(db, 'settings', 'store')); return s.exists() ? s.data() : {}; } catch { return {}; }
  },
  async loadCart(uid) {
    try { const s = await getDoc(doc(db, 'carts', uid)); return s.exists() ? s.data().items || {} : {}; } catch { return {}; }
  },
  async saveCart(uid, items) { await setDoc(doc(db, 'carts', uid), { items, updatedAt: serverTimestamp() }); },
  async placeOrder(order) {
    const ref = await addDoc(collection(db, 'orders'), { ...order, createdAt: serverTimestamp() });
    return ref.id;
  },
  async bookService(req) { await addDoc(collection(db, 'serviceRequests'), { ...req, createdAt: serverTimestamp() }); },
  async updateProfile(uid, data) { await updateDoc(doc(db, 'users', uid), data); },
  async savePushToken(uid, token) { await updateDoc(doc(db, 'users', uid), { expoPushToken: token }); },
  async registerForPush(uid) {
    // Push needs a development build (Expo Go on Android cannot receive push). Skipped safely in Expo Go.
    try {
      if (Constants.appOwnership === 'expo') return null;
      const N = await import('expo-notifications');
      const perm = await N.requestPermissionsAsync();
      if (!perm.granted) return null;
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) return null;
      const token = (await N.getExpoPushTokenAsync({ projectId })).data;
      await this.savePushToken(uid, token);
      return token;
    } catch { return null; }
  },
};

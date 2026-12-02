import React from 'react';
import { TextInput } from 'react-native';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { catalogProducts } from '../src/catalog';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@expo-google-fonts/plus-jakarta-sans', () => ({
  useFonts: () => [true],
  PlusJakartaSans_400Regular: 1, PlusJakartaSans_500Medium: 1, PlusJakartaSans_600SemiBold: 1,
  PlusJakartaSans_700Bold: 1, PlusJakartaSans_800ExtraBold: 1,
}));
jest.mock('../src/api', () => require('./fakeApi'));
jest.mock('../src/firebaseConfig', () => ({ isConfigured: () => true, firebaseConfig: {} }));

jest.setTimeout(90000);
const fake = require('./fakeApi');
const App = require('../App').default;
const T = (name) => screen.getByPlaceholderText(name);
const press = (x) => fireEvent.press(x);
const type = (ph, v) => fireEvent.changeText(T(ph), v);
const SEARCH = 'Search purifiers, filters, UV lamps';

beforeEach(() => fake.__reset());

describe('catalogue data', () => {
  test('50+ products, valid prices, unique ids, one image per product, pumps and dispensers present', () => {
    expect(catalogProducts.length).toBeGreaterThanOrEqual(50);
    catalogProducts.forEach((p) => { expect(p.retailPrice).toBeGreaterThan(p.wholesalePrice); expect(p.stock).toBeGreaterThan(0); });
    expect(new Set(catalogProducts.map((p) => p.id)).size).toBe(catalogProducts.length);
    expect(new Set(catalogProducts.map((p) => p.imageKey)).size).toBe(catalogProducts.length);
    const cats = new Set(catalogProducts.map((p) => p.category));
    ['ro', 'uv', 'uf', 'gravity', 'undersink', 'dispensers', 'pumps', 'commercial', 'accessories'].forEach((c) => expect(cats.has(c)).toBe(true));
    const fs = require('fs');
    catalogProducts.forEach((p) => expect(fs.existsSync(__dirname + '/../assets/products/' + p.imageKey + '.png')).toBe(true));
  });
});

async function registerCustomer() {
  await render(<App />);
  await press(await screen.findByText('Create an account'));
  await type('Aarav Sharma', 'Aarav Sharma'); await type('you@example.com', 'aarav@example.com');
  await type('10-digit number', '9876543210'); await type('At least 6 characters', 'secret1');
  await press(screen.getByText('Create account'));
  await screen.findByText('Top rated', {}, { timeout: 3000 });
}

describe('customer journey', () => {
  test('register validation, search, cart totals, checkout, order saved, live status update', async () => {
    await render(<App />);
    await press(await screen.findByText('Create an account'));
    await press(await screen.findByText('Create account'));
    expect(await screen.findByText('Enter your full name.')).toBeTruthy();
    await type('Aarav Sharma', 'Aarav Sharma'); await type('you@example.com', 'aarav@example.com');
    await type('10-digit number', '9876543210'); await type('At least 6 characters', 'secret1');
    await press(screen.getByText('Create account'));
    expect(await screen.findByText('Top rated', {}, { timeout: 3000 })).toBeTruthy();
    expect(Object.values(fake.__db.users)[0].role).toBe('customer');

    await press(screen.getByText('Shop'));
    await fireEvent.changeText(await screen.findByPlaceholderText(SEARCH), 'zzzz');
    expect(await screen.findByText('No products found')).toBeTruthy();
    await press(screen.getByText('Clear filters'));
    await fireEvent.changeText(T(SEARCH), 'TDS Meter');
    await press((await screen.findAllByText('Digital TDS Meter'))[0]);
    await press(await screen.findByText(/Add to cart/));
    await press(screen.getByLabelText('Go back'));
    await press(screen.getAllByText('Cart').pop());
    expect(await screen.findByText('₹598')).toBeTruthy(); // 499 + 99 delivery

    await press(screen.getByText('Proceed to checkout'));
    await press(await screen.findByText(/Place order/));
    expect(await screen.findByText('Enter house number and street.')).toBeTruthy();
    await type('Flat or house no., street', '12 MG Road'); await type('City', 'Lucknow'); await type('6 digits', '226001');
    await press(screen.getByText(/Place order/));
    expect(await screen.findByText('Order placed', {}, { timeout: 3000 })).toBeTruthy();

    const o = fake.__db.orders[0];
    expect(o).toMatchObject({ status: 'placed', total: 598, userRole: 'customer', paymentMethod: 'cod' });
    expect(o.items[0]).toMatchObject({ name: 'Digital TDS Meter', unitPrice: 499, qty: 1 });

    await press(screen.getByText('Track this order'));
    expect(await screen.findByText('Order status')).toBeTruthy();
    expect(screen.getAllByText('placed').length).toBeGreaterThan(0);
    // Admin changes the status elsewhere; the open customer screen updates by itself.
    await React.act(async () => { fake.__db.orders[0].status = 'shipped'; fake.__emit(); });
    expect(await screen.findAllByText('shipped')).toBeTruthy();
  });

  test('book a service: validation then saved as "requested"', async () => {
    await registerCustomer();
    await press(screen.getByText('Book a service'));
    await press(screen.getByText('Book service'));
    expect(await screen.findByText('Enter the purifier model.')).toBeTruthy();
    await type('e.g. PureFlow Aqua Lite 7L RO', 'PureFlow Aqua Pro 8L RO+UV'); await type('DD/MM/YYYY', '05/12/2026');
    await type('House number, street, city', '12 MG Road, Lucknow');
    await press(screen.getByText('Book service'));
    expect(await screen.findByText('My services', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByText('requested')).toBeTruthy();
    expect(fake.__db.services[0]).toMatchObject({ type: 'Installation', status: 'requested', productName: 'PureFlow Aqua Pro 8L RO+UV' });
  });

  test('wrong password shows an error and does not sign in', async () => {
    await render(<App />);
    await press(await screen.findByText('I already have an account'));
    await type('you@example.com', 'nobody@example.com'); await type('At least 6 characters', 'secret1');
    await press(screen.getByText('Sign in'));
    expect(await screen.findByText('Email or password is incorrect.')).toBeTruthy();
  });
});

describe('demo online payment', () => {
  const toPayment = async () => {
    await registerCustomer();
    await press(screen.getByText('Shop'));
    await fireEvent.changeText(await screen.findByPlaceholderText(SEARCH), 'TDS Meter');
    await press((await screen.findAllByText('Digital TDS Meter'))[0]);
    await press(await screen.findByText(/Add to cart/));
    await press(screen.getByLabelText('Go back'));
    await press(screen.getAllByText('Cart').pop());
    await press(await screen.findByText('Proceed to checkout'));
    await type('Flat or house no., street', '12 MG Road'); await type('City', 'Lucknow'); await type('6 digits', '226001');
    await press(screen.getByText('Online payment (demo)'));
    await press(screen.getByText(/Continue to payment/));
    expect(await screen.findByText('Secure payment')).toBeTruthy();
    expect(screen.getByText(/no real money moves/i)).toBeTruthy();
  };

  test('UPI demo payment succeeds, order is saved as paid (demo)', async () => {
    await toPayment();
    await press(screen.getByText(/^Pay ₹/));
    expect(await screen.findByText('Enter a valid UPI ID, like name@upi.')).toBeTruthy();
    await type('name@upi', 'aarav@upi');
    await press(screen.getByText(/^Pay ₹/));
    expect(await screen.findByText('Order placed', {}, { timeout: 8000 })).toBeTruthy();
    expect(fake.__db.orders[0]).toMatchObject({ paymentMethod: 'online_demo', paymentStatus: 'paid_demo', status: 'placed', total: 598 });
    expect(fake.__db.orders[0].paymentReference).toMatch(/^DEMO-/);
    expect(screen.getByText('Online payment (demo, paid)')).toBeTruthy();
  });

  test('declined demo payment shows an error and creates NO order', async () => {
    await toPayment();
    await type('name@upi', 'fail@upi');
    await press(screen.getByText(/^Pay ₹/));
    expect(await screen.findByText(/bank declined/i, {}, { timeout: 8000 })).toBeTruthy();
    expect(fake.__db.orders.length).toBe(0);
  });
});

describe('dealer workflow', () => {
  test('pending dealer sees retail; after admin approval sees wholesale and bulk minimum is enforced', async () => {
    await render(<App />);
    await press(await screen.findByText('Create an account'));
    await press(screen.getByText('Dealer'));
    await type('Aarav Sharma', 'Dev Dealer'); await type('you@example.com', 'dev@example.com');
    await type('10-digit number', '9876543210'); await type('At least 6 characters', 'secret1');
    await type('Sharma Water Solutions', 'Dev Water Co');
    await press(screen.getByText('Submit dealer application'));
    expect(await screen.findByText('Dealer application pending', {}, { timeout: 3000 })).toBeTruthy();

    await press(screen.getByText('Shop'));
    await fireEvent.changeText(await screen.findByPlaceholderText(SEARCH), 'TDS Meter');
    await screen.findByText('1 product');
    expect(screen.getAllByText('₹499').length).toBeGreaterThan(0);
    expect(screen.queryByText('₹349')).toBeNull();

    // Admin approves (changes dealerStatus + publishes wholesale price)
    await React.act(async () => {
      const u = Object.values(fake.__db.users)[0];
      u.dealerStatus = 'approved'; fake.__db.wholesale = { pf050: 349 }; fake.__emit();
    });
    expect(await screen.findAllByText('₹349')).toBeTruthy();
    expect(screen.queryByText('₹499')).toBeNull();

    // Bulk minimum (50 for accessories): 1 unit must be refused at checkout
    await press((await screen.findAllByText('Digital TDS Meter'))[0]);
    await press(await screen.findByText(/Add to cart/));
    await press(screen.getByLabelText('Go back'));
    await press(screen.getAllByText('Cart').pop());
    expect(await screen.findByText(/Bulk minimum is 50 units/)).toBeTruthy();
    await press(screen.getByText('Proceed to checkout'));
    await type('Flat or house no., street', '12 MG Road'); await type('City', 'Lucknow'); await type('6 digits', '226001');
    await press(screen.getByText(/Place order/));
    expect(await screen.findByText(/Bulk minimum for Digital TDS Meter is 50 units/)).toBeTruthy();
    expect(fake.__db.orders.length).toBe(0);
  });
});

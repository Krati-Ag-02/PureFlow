// DEMO payment gateway. No real money, no real bank. It behaves like a gateway's test mode:
// it checks the details, waits a moment, then says "paid" or "failed".
// To use Razorpay Test Mode later, only startPayment() below needs to change; the screens stay the same.
export const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank'];

export function validatePayment(method, d) {
  const e = {};
  if (method === 'upi') {
    if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test((d.upi || '').trim())) e.upi = 'Enter a valid UPI ID, like name@upi.';
  } else if (method === 'card') {
    const num = (d.card || '').replace(/\s/g, '');
    if (!/^\d{16}$/.test(num)) e.card = 'Enter the 16-digit card number.';
    const m = (d.expiry || '').match(/^(\d{2})\/(\d{2})$/);
    if (!m || +m[1] < 1 || +m[1] > 12) e.expiry = 'Use MM/YY.';
    else if (new Date(2000 + +m[2], +m[1], 0) < new Date()) e.expiry = 'This card has expired.';
    if (!/^\d{3}$/.test(d.cvv || '')) e.cvv = '3 digits.';
    if ((d.holder || '').trim().length < 2) e.holder = 'Enter the name on the card.';
  } else if (method === 'netbanking') {
    if (!d.bank) e.bank = 'Choose your bank.';
  }
  return e;
}

// Test outcomes (like a real gateway's test cards): card ending 0002 or UPI "fail@upi" is declined.
export function startPayment({ amount, method, details, delay = 1800 }) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const card = (details.card || '').replace(/\s/g, '');
      const declined = (method === 'card' && card.endsWith('0002')) || (method === 'upi' && /^fail@/i.test(details.upi || ''));
      if (declined) return resolve({ ok: false, reason: 'The bank declined this payment. Try another method.' });
      resolve({ ok: true, reference: 'DEMO-' + Math.random().toString(36).slice(2, 10).toUpperCase(), amount });
    }, delay);
  });
}

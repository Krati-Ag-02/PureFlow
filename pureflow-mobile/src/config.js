// The only file you edit for the extra services. None of these are secrets:
// a Razorpay *test* key id is public by design, and the Vercel address is just a web address.
export const config = {
  // Razorpay dashboard > Settings > API Keys > Test Mode > Key Id (starts with rzp_test_).
  razorpayKey: 'rzp_test_YOUR_KEY_ID',
  // Your deployed admin site. It hosts /api/notify, which sends push + email + SMS.
  // Example: 'https://pureflow-admin.vercel.app'  (no slash at the end)
  apiBase: 'https://YOUR-ADMIN.vercel.app',
  // Joining bonus for a friend who signs up with a referral code (rupees off the first order).
  referralBonus: 100,
};

export const razorpayReady = () => /^rzp_(test|live)_\w{6,}/.test(config.razorpayKey) && !/YOUR/.test(config.razorpayKey);
export const apiReady = () => /^https?:\/\//.test(config.apiBase) && !/YOUR/.test(config.apiBase);

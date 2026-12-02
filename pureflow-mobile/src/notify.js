// Asks the admin site's serverless function (api/notify.js on Vercel) to send the push, email and SMS.
// Secrets (EmailJS / TextBee keys) live on Vercel, never in this app. Best effort: a failure here
// never blocks an order.
import { api } from './api';
import { apiReady, config } from './config';

export async function notifyServer(event, id) {
  if (!apiReady()) return false;
  try {
    const idToken = await api.getIdToken();
    if (!idToken) return false;
    const res = await fetch(config.apiBase + '/api/notify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, event, id }),
    });
    return res.ok;
  } catch { return false; }
}

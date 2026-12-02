// Free address search and reverse geocoding with OpenStreetMap's Nominatim (no key, no card).
// Nominatim asks apps to send a real User-Agent and to keep to about one request per second.
const BASE = 'https://nominatim.openstreetmap.org';
const HEADERS = { 'User-Agent': 'PureFlowStoreApp/1.0 (student project)', 'Accept-Language': 'en' };

export function toAddress(r) {
  const a = r.address || {};
  const line = [a.house_number, a.road || a.pedestrian || a.footway, a.neighbourhood || a.suburb || a.hamlet].filter(Boolean).join(', ')
    || String(r.display_name || '').split(',').slice(0, 2).join(',').trim();
  const city = a.city || a.town || a.village || a.county || a.state_district || '';
  const pin = String(a.postcode || '').replace(/\s/g, '');
  return { line, city, pin: /^\d{6}$/.test(pin) ? pin : '', lat: Number(r.lat), lng: Number(r.lon), label: r.display_name || '' };
}

export async function searchPlaces(q) {
  if (q.trim().length < 3) return [];
  const url = `${BASE}/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(q.trim())}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error('Search failed');
  return (await res.json()).map(toAddress);
}

export async function reverseGeocode(lat, lng) {
  const url = `${BASE}/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error('Lookup failed');
  const r = await res.json();
  if (r.error) throw new Error('No address here');
  return toAddress({ ...r, lat, lon: lng });
}

export const mapsLink = (lat, lng) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

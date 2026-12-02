// n8n Code node ("Run once for all items"). Picks the active product that was posted LEAST recently
// (never-posted products first). This is how the same product is never posted twice in a row.
const items = $input.all().map((i) => i.json);
const toMs = (v) => {
  if (!v) return 0;
  if (v._seconds) return v._seconds * 1000;
  const t = Date.parse(v);
  return isNaN(t) ? 0 : t;
};
const idOf = (p) => p.id || p._id || p.name;
const active = items.filter((p) => p.isActive !== false && p.name && (p.imageKey || p.imageUrl));
if (!active.length) throw new Error('No active products with an image in the catalogue.');
active.sort((a, b) => toMs(a.instagramPostedAt) - toMs(b.instagramPostedAt) || String(idOf(a)).localeCompare(String(idOf(b))));
const p = active[0];
const cfg = $('Config').first().json;
const site = String(cfg.siteUrl || '').replace(/\/$/, '');
const price = Number(p.retailPrice || 0).toLocaleString('en-IN');
return [{ json: {
  productId: idOf(p), productName: p.name, category: p.category || 'water purifier', capacity: p.capacity || '',
  tech: p.tech || '', price, description: p.description || '',
  fallbackImageUrl: p.imageUrl || (site && p.imageKey ? `${site}/products/${p.imageKey}.png` : ''),
  imagePrompt: `Professional studio product photo of a modern ${p.category || ''} home water purifier (${p.tech || 'RO UV'}), navy blue and teal colour scheme, clean light background, soft shadow, premium advertising style, square composition, no text, no logos`,
} }];

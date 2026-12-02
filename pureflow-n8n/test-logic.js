const fs = require('fs'), path = require('path'), assert = require('assert');
const run = (file, ctx) => {
  const code = fs.readFileSync(path.join(__dirname, 'code', file), 'utf8');
  const fn = new Function('$input', '$', '$json', code);
  const nodes = ctx.nodes || {};
  return fn({ all: () => ctx.items.map((json) => ({ json })), first: () => ({ json: ctx.items[0] }) }, (n) => ({ first: () => ({ json: nodes[n] }) }), ctx.items[0]);
};
const cfg = { siteUrl: 'https://pureflow.vercel.app/' };
const prods = [
  { id: 'pf001', name: 'A', category: 'ro', imageKey: 'p01', retailPrice: 14999, isActive: true, instagramPostedAt: '2026-11-30T10:00:00Z' },
  { id: 'pf002', name: 'B', category: 'uv', imageKey: 'p02', retailPrice: 5000, isActive: true, instagramPostedAt: null },
  { id: 'pf003', name: 'C', category: 'uf', imageKey: 'p03', retailPrice: 3000, isActive: false, instagramPostedAt: null },
  { id: 'pf004', name: 'D', category: 'ro', imageKey: 'p04', retailPrice: 100, isActive: true, instagramPostedAt: '2026-11-01T10:00:00Z' },
];
// 1. never-posted active product wins; inactive is skipped
let r = run('pick-product.js', { items: prods, nodes: { Config: cfg } });
assert.strictEqual(r[0].json.productId, 'pf002'); assert.strictEqual(r[0].json.fallbackImageUrl, 'https://pureflow.vercel.app/products/p02.png');
// 2. once everything has been posted, the OLDEST post is chosen (no duplicates in a row)
const posted = prods.map((p) => ({ ...p, instagramPostedAt: p.instagramPostedAt || '2026-12-01T01:00:00Z' }));
r = run('pick-product.js', { items: posted, nodes: { Config: cfg } });
assert.strictEqual(r[0].json.productId, 'pf004');
// 3. simulate 3 consecutive days: each day marks the pick as posted -> 3 different products
const sim = prods.filter((p) => p.isActive).map((p) => ({ ...p })); const seen = [];
for (let day = 0; day < 3; day++) { const pick = run('pick-product.js', { items: sim, nodes: { Config: cfg } })[0].json.productId; seen.push(pick); sim.find((p) => p.id === pick).instagramPostedAt = new Date(Date.UTC(2026, 11, 2 + day)).toISOString(); }
assert.strictEqual(new Set(seen).size, 3, 'duplicates: ' + seen);
// 4. empty catalogue throws a clear error
assert.throws(() => run('pick-product.js', { items: [], nodes: { Config: cfg } }), /No active products/);
// 5. caption builder: cleans hashtags, dedupes, caps at 15 and 2200 chars
const gem = (o) => ({ candidates: [{ content: { parts: [{ text: '```json\n' + JSON.stringify(o) + '\n```' }] } }] });
r = run('build-caption.js', { items: [gem({ caption: 'Pure water, every sip.', hashtags: ['#WaterPurifier', 'clean water', 'WaterPurifier', ...Array.from({ length: 30 }, (_, i) => 'tag' + i)] })], nodes: { 'Pick product': { productId: 'pf002' } } });
assert.ok(r[0].json.caption.startsWith('Pure water, every sip.')); assert.strictEqual(r[0].json.hashtags.length, 15); assert.ok(r[0].json.hashtags.includes('#cleanwater'));
assert.strictEqual(new Set(r[0].json.hashtags).size, 15);
r = run('build-caption.js', { items: [gem({ caption: 'x'.repeat(3000), hashtags: ['a1'] })], nodes: { 'Pick product': {} } });
assert.ok(r[0].json.caption.length <= 2200);
assert.throws(() => run('build-caption.js', { items: [{ candidates: [{ content: { parts: [{ text: 'sorry' }] } }] }], nodes: { 'Pick product': {} } }), /valid JSON/);
// 6. image url conversion to 1080 jpg
r = run('build-image-url.js', { items: [{ secure_url: 'https://res.cloudinary.com/x/image/upload/v1/pf.png' }], nodes: { 'Build caption': { productId: 'p' } } });
assert.strictEqual(r[0].json.imageUrl, 'https://res.cloudinary.com/x/image/upload/c_fill,w_1080,h_1080,q_auto,f_jpg/v1/pf.jpg');
assert.throws(() => run('build-image-url.js', { items: [{ error: 'bad' }], nodes: { 'Build caption': {} } }), /secure_url/);
// 7. logs
r = run('prepare-log.js', { items: [{ productId: 'pf002', productName: 'B', __status: 'skipped_not_configured', caption: 'c' }] });
assert.strictEqual(r[0].json.body.fields.status.stringValue, 'skipped_not_configured');
assert.ok(!isNaN(Date.parse(r[0].json.body.fields.timestamp.timestampValue)));
r = run('prepare-log.js', { items: [{ productId: 'pf002' }] }); assert.strictEqual(r[0].json.body.fields.status.stringValue, 'published');
r = run('error-log.js', { items: [{ execution: { lastNodeExecuted: 'Publish', error: { message: 'Invalid token' } } }] });
assert.strictEqual(r[0].json.body.fields.status.stringValue, 'error'); assert.strictEqual(r[0].json.body.fields.error.stringValue, 'Invalid token');
// 8. Firestore REST -> plain JSON, then straight into the picker (full read path)
const rest = { documents: [
  { name: 'projects/p/databases/(default)/documents/products/pf001', fields: { name: { stringValue: 'A' }, category: { stringValue: 'ro' }, imageKey: { stringValue: 'p01' }, retailPrice: { integerValue: '14999' }, isActive: { booleanValue: true }, instagramPostedAt: { nullValue: null }, features: { arrayValue: { values: [{ stringValue: 'x' }] } } } },
  { name: 'projects/p/databases/(default)/documents/products/pf002', fields: { name: { stringValue: 'B' }, imageKey: { stringValue: 'p02' }, isActive: { booleanValue: true }, instagramPostedAt: { timestampValue: '2026-11-30T10:00:00Z' } } } ] };
const flat = run('flatten-products.js', { items: [rest] });
assert.strictEqual(flat.length, 2); assert.strictEqual(flat[0].json.id, 'pf001'); assert.strictEqual(flat[0].json.retailPrice, 14999); assert.deepStrictEqual(flat[0].json.features, ['x']);
r = run('pick-product.js', { items: flat.map((x) => x.json), nodes: { Config: cfg } });
assert.strictEqual(r[0].json.productId, 'pf001');
assert.throws(() => run('flatten-products.js', { items: [{}] }), /No products found/);
console.log('All workflow-logic checks passed');

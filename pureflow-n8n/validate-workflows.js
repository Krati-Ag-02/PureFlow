// Structural checks (not a substitute for running n8n): valid JSON, no dangling links, code nodes parse, no stray secrets.
const fs = require('fs'), assert = require('assert');
for (const f of ['pureflow-instagram-daily.json', 'pureflow-error-logger.json']) {
  const wf = JSON.parse(fs.readFileSync(f, 'utf8'));
  const names = new Set(wf.nodes.map((n) => n.name));
  assert.strictEqual(names.size, wf.nodes.length, 'duplicate node names');
  for (const [from, c] of Object.entries(wf.connections)) { assert.ok(names.has(from), 'bad source ' + from); c.main.flat().forEach((l) => assert.ok(names.has(l.node), 'bad target ' + l.node)); }
  const trig = wf.nodes.filter((n) => /Trigger$/.test(n.type.replace('n8n-nodes-base.', '').replace(/^./, (x) => x.toUpperCase()))); assert.ok(trig.length >= 1, 'no trigger');
  // every non-trigger node is reachable
  const reach = new Set([trig[0].name]); let grow = true;
  while (grow) { grow = false; for (const [a, c] of Object.entries(wf.connections)) if (reach.has(a)) c.main.flat().forEach((l) => { if (!reach.has(l.node)) { reach.add(l.node); grow = true; } }); }
  wf.nodes.forEach((n) => assert.ok(reach.has(n.name), 'unreachable: ' + n.name));
  wf.nodes.filter((n) => n.type.endsWith('.code')).forEach((n) => { try { new Function('$input', '$', '$json', n.parameters.jsCode); } catch (e) { throw new Error(n.name + ': ' + e.message); } });
  assert.ok(!/AIza|EAA[A-Za-z0-9]{20}/.test(JSON.stringify(wf)), 'looks like a real key is embedded');
  console.log(f, '->', wf.nodes.length, 'nodes OK');
}

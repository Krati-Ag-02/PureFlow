// n8n Code node. Turns Gemini's JSON answer into the final Instagram caption.
const base = $('Pick product').first().json;
const res = $input.first().json;
let text = res?.candidates?.[0]?.content?.parts?.[0]?.text || '';
text = text.replace(/```json|```/g, '').trim();
let parsed;
try { parsed = JSON.parse(text); } catch (e) { throw new Error('Gemini did not return valid JSON: ' + text.slice(0, 120)); }
if (!parsed.caption || !Array.isArray(parsed.hashtags)) throw new Error('Gemini JSON is missing caption or hashtags.');
const tags = [...new Set(parsed.hashtags.map((h) => '#' + String(h).replace(/[^\p{L}\p{N}_]/gu, '')).filter((h) => h.length > 1))].slice(0, 15);
let caption = `${String(parsed.caption).trim()}\n\n${tags.join(' ')}`;
if (caption.length > 2200) caption = caption.slice(0, 2197) + '...';
return [{ json: { ...base, caption, hashtags: tags } }];

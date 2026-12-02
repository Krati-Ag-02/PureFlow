// n8n Code node. Builds the Firestore REST body for an instagramLogs document.
// status: published | skipped_not_configured | error
const d = $input.first().json;
const s = (v) => ({ stringValue: String(v ?? '') });
return [{ json: { body: { fields: {
  productId: s(d.productId), productName: s(d.productName), status: s(d.__status || 'published'),
  instagramPostId: s(d.instagramPostId), error: s(d.__error), caption: s(d.caption), imageUrl: s(d.imageUrl),
  timestamp: { timestampValue: new Date().toISOString() },
} } } }];

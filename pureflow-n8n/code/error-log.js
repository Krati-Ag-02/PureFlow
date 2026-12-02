// n8n Code node inside the Error Workflow. Records any failure in instagramLogs.
const e = $input.first().json;
const s = (v) => ({ stringValue: String(v ?? '') });
return [{ json: { body: { fields: {
  productId: s(''), productName: s(e.execution?.lastNodeExecuted || 'unknown step'), status: s('error'), instagramPostId: s(''),
  error: s(String(e.execution?.error?.message || 'Unknown error').slice(0, 500)), caption: s(''), imageUrl: s(''),
  timestamp: { timestampValue: new Date().toISOString() },
} } } }];

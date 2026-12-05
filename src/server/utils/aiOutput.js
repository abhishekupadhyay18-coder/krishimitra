/** Parses JSON that may be wrapped in markdown code fences. Throws if it is not valid JSON. */
export function parseJsonLoose(text) {
  const cleaned = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

/** Recursively limits string length and array size so oversized AI output cannot reach the client. */
export function clipStrings(value, maxLen = 300, maxItems = 8) {
  if (typeof value === 'string') return value.slice(0, maxLen);
  if (Array.isArray(value)) return value.slice(0, maxItems).map((v) => clipStrings(v, maxLen, maxItems));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clipStrings(v, maxLen, maxItems)]));
  }
  return value;
}

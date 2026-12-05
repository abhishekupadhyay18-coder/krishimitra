/** Normalises a person's name for comparison: case, extra spaces and dots are ignored. */
export function normalizeName(value) {
  return String(value ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.,'’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sameName(a, b) {
  const x = normalizeName(a);
  return x.length > 0 && x === normalizeName(b);
}

// Form ke values ko server ke payload mein badalne ka helper.
// Text fields trim hote hain. Naya record banate waqt khali fields bheji hi nahi jatin (server optional maanta hai).
// Edit karte waqt khali field '' ke saath jati hai, taake server purani value saaf kar de.

export function toPayload(values, { isEdit = false } = {}) {
  const payload = {};
  for (const [key, value] of Object.entries(values)) {
    const text = typeof value === 'string' ? value.trim() : value;
    if (text === '' && !isEdit) continue;
    payload[key] = text;
  }
  return payload;
}

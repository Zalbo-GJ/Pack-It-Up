import { itemKey } from './checklist';

/** Words people say before an item that aren't part of its name. */
const FILLER = /^(?:a|an|some|my|the|our|two|2|extra)\s+/i;

/**
 * Splits "sunscreen, flip flops and a hat" (typed or dictated) into
 * ["Sunscreen", "Flip flops", "Hat"]: commas, new lines, "and", "&", "+" and
 * "plus" separate items; filler words are dropped; duplicates removed.
 */
export function parseQuickAdd(text: string): string[] {
  const parts = text
    .split(/,|;|\n|\s+&\s+|\s+\+\s+|\s+and\s+|\s+plus\s+/i)
    .map((p) => p.trim().replace(/[.!]+$/, '').replace(FILLER, '').trim())
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1));
  const seen = new Set<string>();
  return parts.filter((p) => {
    const k = itemKey(p);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

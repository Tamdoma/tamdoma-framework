import { createHash } from 'node:crypto';

export function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function hashInt(value) {
  return Number.parseInt(sha256Hex(value).slice(0, 12), 16);
}

export function pick(values, seed) {
  return values[hashInt(seed) % values.length];
}

export function weightedPick(weights, seed) {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  const target = hashInt(seed) % total;
  let cursor = 0;

  for (const [key, weight] of entries) {
    cursor += weight;
    if (target < cursor) {
      return key;
    }
  }

  return entries[entries.length - 1][0];
}

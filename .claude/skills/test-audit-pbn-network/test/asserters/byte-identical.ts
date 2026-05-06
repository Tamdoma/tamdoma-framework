import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function assertByteIdentical(firstPaths: string[], secondPaths: string[]): void {
  const first = firstPaths.map(sha256File);
  const second = secondPaths.map(sha256File);
  if (JSON.stringify(first) !== JSON.stringify(second)) {
    throw new Error(`byte-identical assertion failed: ${JSON.stringify({ first, second })}`);
  }
}

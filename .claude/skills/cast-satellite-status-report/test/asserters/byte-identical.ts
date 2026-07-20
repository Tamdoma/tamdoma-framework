import { readFileSync } from 'node:fs';

export function assertByteIdentical(leftPath: string, rightPath: string): void {
  const left = readFileSync(leftPath, 'utf8');
  const right = readFileSync(rightPath, 'utf8');
  if (left !== right) throw new Error(`bytes differ: ${leftPath} ${rightPath}`);
}
